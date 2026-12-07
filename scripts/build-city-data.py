"""Compatibility entry point for the explicit curated city collection.
Edit data/curated-cities.json, then run this script without arguments.
Natural Earth population thresholds no longer determine membership.
"""
import pathlib, subprocess, sys
if len(sys.argv) != 1:
    raise SystemExit('Edit data/curated-cities.json; this builder takes no source arguments.')
subprocess.run(['node', 'scripts/build-city-data.cjs'], cwd=pathlib.Path(__file__).resolve().parents[1], check=True)
