"""Build the current standalone walkthrough, including every active material texture."""
from pathlib import Path
import runpy

runpy.run_path(str(Path(__file__).resolve().parent / "output/jaipur-home/rebuild_walkthrough.py"), run_name="__main__")
