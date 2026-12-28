# Adds Aero Fighter X to the ZachsApps.org market the same way the dashboard's "Add a new game" does,
# using the market's own release code. Runs inside the market container. Prints ADDED or ALREADY.
import sys, json, pathlib, hashlib, shutil, datetime
sys.path.insert(0, '/app')
from common import STATE, ADDED, NAMES, added_games, atomic_json, load, release, inspect
FILE = 'AeroFighterX.apk'; NAME = 'Aero Fighter X'; SLUG = 'aero-fighter-x'; PKG = 'org.zachsapps.aerofighterx'; GENRE = 'Action'
DESC = ('A 2D fighting game with 18 fighters and 44 stages. Throw combos, supers and Ultras, climb the arcade ladder to '
        'the final boss, or fight a friend on one phone or online. Earn trophies and level up fighters to unlock colors.')
here = pathlib.Path(__file__).parent; apk = here / FILE; cov = here / 'cover.jpg'
records = load()
if FILE in records: print('ALREADY'); sys.exit(0)
if any(r.get('package') == PKG for r in records.values()): sys.exit('This app is already on the market under another name.')
added = added_games()
if SLUG in {v.get('id') for v in added.values()} | {'super-aero-bowl', 'legend-of-zippy', 'aero-arena-royale'}: sys.exit('A game with that name is already on the market.')
meta = inspect(apk)
if meta['package'] != PKG: sys.exit('Wrong APK (package %s).' % meta['package'])
same = [r for k, r in records.items() if k in ('ForkliftShift.apk', 'HitOrMiss.apk', 'JamminWithDan.apk', 'GolfWithMark.apk', 'PugetSoundDerby.apk', 'AeroKarts.apk', 'FoundingFathers.apk')]
if same and not any(r.get('signers') == meta['signers'] for r in same): sys.exit('This APK is not signed with the same key as the other games.')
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
