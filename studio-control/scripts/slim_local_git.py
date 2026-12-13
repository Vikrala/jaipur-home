#!/usr/bin/env python3
"""Keep full history on the remote and only the current snapshot locally.

Run from an ordinary Terminal. --check inspects the plan without changing Git.
The script pushes normally, verifies a depth-one clone, preserves working files,
then replaces local Git metadata and removes only clean, remote-backed worktrees.
No remote history rewrite, force push, or model-file replacement is performed.
"""
from pathlib import Path
import argparse
import json
import os
import shutil
import subprocess
import sys
import tempfile

DEFAULT_PROJECT = Path('/Users/kriti/Documents/ChatGPT/jaipur home')
TRANSFER_META = Path('/tmp/jaipur-home-git-sync-current.json')


def command(*args, check=True):
    result = subprocess.run([str(a) for a in args], text=True, capture_output=True,
                            env={**os.environ, 'GIT_OPTIONAL_LOCKS': '0'})
    if check and result.returncode:
        raise RuntimeError(result.stderr.strip() or result.stdout.strip() or str(args))
    return result


def git(git_dir, project, *args, check=True):
    return command('git', '--git-dir=' + str(git_dir), '--work-tree=' + str(project),
                   *args, check=check)


def disk_bytes(path):
    if not path.exists():
        return 0
    return sum(p.stat().st_size for p in path.rglob('*') if p.is_file())


def worktrees(project):
    raw = command('git', '-C', project, 'worktree', 'list', '--porcelain').stdout
    return [dict(line.partition(' ')[::2] for line in block.splitlines())
            for block in raw.strip().split('\n\n') if block.strip()]


def check_clean(git_dir, project):
    status = git(git_dir, project, 'status', '--porcelain=v1', '-z').stdout
    if status:
        raise RuntimeError('Uncommitted changes found. Commit them before compacting: ' + str(project))


def inspect(project, requested_source=None):
    project = project.resolve()
    original = project / '.git'
    if not original.is_dir() or original.is_symlink():
        raise RuntimeError('Expected the main checkout with its own .git directory: ' + str(project))
    common = command('git', '-C', project, 'rev-parse', '--path-format=absolute',
                     '--git-common-dir').stdout.strip()
    if Path(common).resolve() != original.resolve():
        raise RuntimeError('This utility must run on the main checkout, not a linked worktree.')
    source = Path(requested_source).resolve() if requested_source else original
    if not requested_source and project == DEFAULT_PROJECT and TRANSFER_META.exists():
        candidate = Path(json.loads(TRANSFER_META.read_text())['git_dir'])
        if candidate.is_dir():
            source = candidate.resolve()
    check_clean(source, project)
    # An old main index may be behind the transfer repo, but must not have unrelated staged edits.
    staged = git(original, project, 'diff', '--cached', '--quiet', check=False)
    if staged.returncode:
        raise RuntimeError('The original checkout has staged changes; preserve them before compacting.')
    expected = git(source, project, 'rev-parse', 'refs/heads/main').stdout.strip()
    if git(source, project, 'rev-parse', 'HEAD').stdout.strip() != expected:
        raise RuntimeError('The source repository must have main checked out.')
    tree = git(source, project, 'rev-parse', expected + '^{tree}').stdout.strip()
    remote = git(source, project, 'remote', 'get-url', 'origin').stdout.strip()
    linked = []
    for record in worktrees(project):
        path = Path(record['worktree']).resolve()
        if path == project:
            continue
        if 'locked' in record or not path.is_dir():
            raise RuntimeError('Locked/missing linked worktree needs review: ' + str(path))
        status = command('git', '-C', path, 'status', '--porcelain=v1', '-z').stdout
        ignored = command('git', '-C', path, 'ls-files', '--others', '--ignored',
                          '--exclude-standard', '-z').stdout
        if status or ignored:
            raise RuntimeError('Linked worktree has changes or ignored local files; leaving it intact: ' + str(path))
        if git(source, project, 'merge-base', '--is-ancestor', record['HEAD'], expected,
               check=False).returncode:
            raise RuntimeError('Linked worktree commit is not in main; leaving it intact: ' + str(path))
        linked.append(path)
    # Every branch/tag must already belong to the history being published.
    refs = git(original, project, 'for-each-ref', '--format=%(refname)',
               'refs/heads', 'refs/tags').stdout.splitlines()
    for ref in refs:
        commit = git(original, project, 'rev-parse', ref + '^{commit}').stdout.strip()
        if git(source, project, 'merge-base', '--is-ancestor', commit, expected,
               check=False).returncode:
            raise RuntimeError('Local ref has history outside main; preserve it before compacting: ' + ref)
    return project, original, source, expected, tree, remote, linked


def compact(project, source=None, check_only=False):
    project, original, source, expected, tree, remote, linked = inspect(project, source)
    plan = {'project': str(project), 'source_git': str(source), 'head': expected,
            'remote': remote, 'local_git_mib': round(disk_bytes(original) / 1048576, 2),
            'clean_old_worktrees': [str(p) for p in linked],
            'old_worktrees_mib': round(sum(disk_bytes(p) for p in linked) / 1048576, 2),
            'target_local_history_depth': 1, 'remote_history_rewritten': False,
            'local_metadata_writable_in_this_process': os.access(original, os.W_OK)}
    print(json.dumps(plan, indent=2), flush=True)
    if check_only:
        return plan
    # All network operations finish before any existing local history is removed.
    print('Publishing pending commits with a normal fast-forward push...', flush=True)
    command('git', '--git-dir=' + str(source), 'push', remote, 'main:main')
    remote_head = command('git', 'ls-remote', '--heads', remote, 'main').stdout.split()
    if not remote_head or remote_head[0] != expected:
        raise RuntimeError('Remote main does not match the current commit; nothing local was deleted.')
    stage = Path(tempfile.mkdtemp(prefix='.jaipur-git-shallow-', dir=project.parent))
    fresh = stage / 'checkout'
    old = stage / 'old.git'
    installed = False
    swapped = False
    before = disk_bytes(original) + sum(disk_bytes(p) for p in linked)
    transfer_parent = None
    if source != original and source.parent.name.startswith('jaipur-home-git-sync-'):
        transfer_parent = source.parent
        before += disk_bytes(transfer_parent)
    try:
        print('Downloading only the current main snapshot...', flush=True)
        command('git', 'clone', '--depth=1', '--single-branch', '--no-tags',
                '--branch=main', '--no-checkout', remote, fresh)
        fresh_git = fresh / '.git'
        if git(fresh_git, project, 'rev-parse', 'HEAD').stdout.strip() != expected:
            raise RuntimeError('Remote changed during preparation; old local history is intact.')
        if git(fresh_git, project, 'rev-parse', 'HEAD^{tree}').stdout.strip() != tree:
            raise RuntimeError('Fresh snapshot differs from the current model.')
        if git(fresh_git, project, 'rev-parse', '--is-shallow-repository').stdout.strip() != 'true':
            raise RuntimeError('Fresh clone is not shallow.')
        if git(fresh_git, project, 'rev-list', '--count', 'HEAD').stdout.strip() != '1':
            raise RuntimeError('Fresh clone unexpectedly includes historical commits.')
        if (fresh_git / 'objects/info/alternates').exists():
            raise RuntimeError('Fresh clone depends on another local object store.')
        git(fresh_git, project, 'read-tree', 'HEAD')
        for key in ['user.name', 'user.email']:
            value = git(source, project, 'config', '--get', key, check=False)
            if value.returncode == 0:
                git(fresh_git, project, 'config', key, value.stdout.strip())
        git(fresh_git, project, 'config', 'remote.origin.tagOpt', '--no-tags')
        git(fresh_git, project, 'config', 'fetch.prune', 'true')
        check_clean(fresh_git, project)
        git(fresh_git, project, 'fsck', '--full')
        # Re-check for edits made while the clone was downloading.
        now = inspect(project, source)
        if now[3:5] != (expected, tree) or now[6] != linked:
            raise RuntimeError('Repository/worktree state changed during preparation.')
        for path in linked:
            print('Removing verified clean older worktree: ' + str(path), flush=True)
            command('git', '-C', project, 'worktree', 'remove', path)
        print('Replacing local Git metadata; model files stay in place...', flush=True)
        os.replace(original, old)
        swapped = True
        os.replace(fresh_git, original)
        installed = True
        check_clean(original, project)
        git(original, project, 'fsck', '--full')
        if git(original, project, 'rev-parse', 'HEAD').stdout.strip() != expected:
            raise RuntimeError('Installed HEAD verification failed.')
    except BaseException:
        if swapped:
            if installed:
                os.replace(original, stage / 'failed-new.git')
            os.replace(old, original)
        shutil.rmtree(stage)
        raise
    # Only now discard the verified, remote-backed old objects and temporary copy.
    shutil.rmtree(old)
    shutil.rmtree(stage)
    if transfer_parent:
        shutil.rmtree(transfer_parent)
    if project == DEFAULT_PROJECT and TRANSFER_META.exists():
        metadata = json.loads(TRANSFER_META.read_text())
        metadata.update(git_dir=str(original), commit=expected,
                        publish_status='Published; local history compacted to depth one.',
                        local_shallow=True, local_history_depth=1)
        TRANSFER_META.write_text(json.dumps(metadata, indent=2) + '\n')
    result = {'head': expected, 'remote': remote, 'remote_history_preserved': True,
              'local_history_depth': 1, 'local_git_mib': round(disk_bytes(original) / 1048576, 2),
              'reclaimed_mib': round((before - disk_bytes(original)) / 1048576, 2),
              'working_files_untouched': True, 'clean': True}
    print('Completed: ' + json.dumps(result, indent=2), flush=True)
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project', type=Path, default=DEFAULT_PROJECT)
    parser.add_argument('--transfer-git-dir', type=Path)
    parser.add_argument('--check', action='store_true')
    args = parser.parse_args()
    try:
        compact(args.project, args.transfer_git_dir, args.check)
    except (RuntimeError, OSError, ValueError) as error:
        print('Stopped: ' + str(error), file=sys.stderr)
        return 1
    return 0


if __name__ == '__main__':
    raise SystemExit(main())
