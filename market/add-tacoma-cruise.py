# Adds Tacoma Cruise to the ZachsApps.org market the same way the dashboard's "Add a new game" does,
# using the market's own release code. Runs inside the market container. Prints ADDED or ALREADY.
import sys, json, pathlib, hashlib, shutil, datetime
sys.path.insert(0, '/app')
from common import STATE, ADDED, NAMES, added_games, atomic_json, load, release, inspect
FILE = 'TacomaCruise.apk'; NAME = 'Tacoma Cruise'; SLUG = 'tacoma-cruise'; PKG = 'org.zachsapps.tacomacruise'; GENRE = 'Racing'
SIGNER = '7f14821ed92d4d1701146be2a9a46f86ef781c0622c3e9582f41f6af46bf0754'   # Tacoma Cruise's own signing key
DESC = ('Drive around Tacoma, Washington in full 3D. Cross the Narrows Bridge, find the landmarks, race across town, run '
        'deliveries, or take a slow Sunday drive. Real streets, 8 cars, a home garage, the Vashon ferry and an easy mode.')
here = pathlib.Path(__file__).parent; apk = here / FILE; cov = here / 'cover.jpg'
records = load()
if FILE in records: print('ALREADY'); sys.exit(0)
if any(r.get('package') == PKG for r in records.values()): sys.exit('This app is already on the market under another name.')
added = added_games()
if SLUG in {v.get('id') for v in added.values()} | {'super-aero-bowl', 'legend-of-zippy', 'aero-arena-royale'}: sys.exit('A game with that name is already on the market.')
meta = inspect(apk)
if meta['package'] != PKG: sys.exit('Wrong APK (package %s).' % meta['package'])
if meta['signers'] != [SIGNER]: sys.exit('This APK is not signed with the Tacoma Cruise key.')
DATA = STATE / 'arcade-deluxe'; MEDIA = DATA / 'media'
if not MEDIA.is_dir(): sys.exit('The market has no media folder.')
digest = hashlib.sha256(cov.read_bytes()).hexdigest(); dst = MEDIA / (digest + '.jpg')
if not dst.exists(): shutil.copyfile(cov, dst)
now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
entry = dict(id=SLUG, name=NAME, genre=GENRE, description=DESC, cover='/arcade-media/' + digest + '.jpg', trailer='', caption='', at=now)
before = dict(added); NAMES[FILE] = NAME
try:
    rec = release(FILE, apk, meta)
    added[FILE] = entry
    atomic_json(ADDED, added)                 # the game entry first, as the dashboard does
    records = load(); records[FILE] = rec
    atomic_json(STATE / 'releases.json', records)
except Exception:
    atomic_json(ADDED, before); raise
# it is no longer "Coming soon"
PAGES = DATA / 'publish.json'
try:
    record = json.loads(PAGES.read_text()); cur = record['current']
    if NAME in cur.get('upcoming', []):
        nxt = json.loads(json.dumps(cur)); nxt['upcoming'] = [t for t in nxt['upcoming'] if t != NAME]
        item = dict(at=now, label='Add ' + NAME, revision=record['revision'], value=cur)
        atomic_json(PAGES, dict(revision=record['revision'] + 1, current=nxt, history=[item] + record['history'][:19]))
        print('  taken off the Coming soon list')
except FileNotFoundError: pass
except Exception as e: print('  (left the Coming soon list alone: %s)' % e)
print('ADDED build %s' % meta['versionCode'])
