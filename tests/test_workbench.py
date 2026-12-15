"""Run with python tests/test_workbench.py (playwright + Chromium installed).
Mocks GitHub; never uses a real token or writes to a repository.
"""
import json, pathlib, os, unittest
from playwright.sync_api import sync_playwright
ROOT=pathlib.Path(__file__).resolve().parents[1]
# Deterministic test fixture, independent of the growing production registry.
SEED={'schemaVersion':2,'explorations':[{'id':'test-first','title':'First exploration','chapter':'Complex analysis','stage':'prototype','implementations':[]},{'id':'chladni-plate','title':'Chladni Plate','chapter':'Bessel functions','stage':'prototype','implementations':[{'kind':'github','htmlPath':'explorations/chladni-plate.html'}]},{'id':'test-concept','title':'Concept','chapter':'Complex analysis','stage':'concept','implementations':[]}]}
URL='https://api.github.com/repos/equalsharepress/special-functions/contents/registry/registry.json'
class Workbench(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pw=sync_playwright().start()
        executable=os.getenv('CHROMIUM_PATH','/usr/bin/chromium')
        cls.browser=cls.pw.chromium.launch(executable_path=executable if pathlib.Path(executable).exists() else None,args=['--no-sandbox'])
    @classmethod
    def tearDownClass(cls):
        cls.browser.close();cls.pw.stop()
    def setUp(self):
        self.page=self.browser.new_page(accept_downloads=True);self.page.set_default_timeout(4000);self.errors=[];self.writes=[];self.remote=json.loads(json.dumps(SEED));self.sha='initial-sha';self.fail=False
        self.page.on('pageerror',lambda e:self.errors.append(str(e)))
        self.page.on('dialog',lambda d:d.accept('test-new' if d.type=='prompt' else None))
        self.page.evaluate("""seed=>{window.mock={remote:seed,sha:'initial-sha',fail:false,writes:[]};window.fetch=async(url,opts={})=>{const m=window.mock;const response=(v,status=200)=>new Response(JSON.stringify(v),{status});if(url==='../registry/registry.json')return response(seed);if(!url.startsWith('https://api.github.com/repos/equalsharepress/special-functions/contents/registry/registry.json'))throw Error('Unexpected URL');if(opts.method==='GET')return response({type:'file',encoding:'base64',content:btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(m.remote)))),sha:m.sha});const body=JSON.parse(opts.body);m.writes.push(body);if(m.fail||body.sha!==m.sha)return response({message:'Conflict'},409);m.remote=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(body.content),c=>c.charCodeAt(0))));m.sha='next-sha';return response({content:{sha:m.sha},commit:{html_url:'https://github.com/equalsharepress/special-functions/commit/test'}})}}""",SEED)
        self.page.set_content((ROOT/'tools/workbench.html').read_text())
        self.page.wait_for_function("()=>document.querySelector('#match').textContent.startsWith('3 of')")
    def tearDown(self):
        self.page.close();self.assertEqual(self.errors,[])
    def connect(self):
        self.page.evaluate('r=>window.mock.remote=r',self.remote)
        p=self.page;p.locator('#connection summary').click();p.locator('#token').fill('fake-test-token');p.locator('#load').click();p.wait_for_function("()=>document.querySelector('#origin').textContent.startsWith('GitHub') && !document.querySelector('#load').disabled")
    def edit(self,text):self.page.locator('[data-field=title]').fill(text)
    def commit(self):
        p=self.page;p.locator('#save').click();p.locator('#confirmCommit').click();p.wait_for_function("()=>!document.querySelector('#load').disabled"); self.remote=p.evaluate('window.mock.remote');self.writes=p.evaluate('window.mock.writes')
    def test_save_revert_repeat(self):
        self.connect();p=self.page;title=self.remote['explorations'][0]['title'];self.edit('New – α');self.assertTrue(p.locator('#save').is_enabled());self.edit(title);self.assertFalse(p.locator('#save').is_enabled());self.edit('New – α');p.locator('#save').click();self.assertIn('title',p.locator('#diff').inner_text());p.locator('#cancelCommit').click();self.commit();self.assertEqual(self.remote['explorations'][0]['title'],'New – α');self.assertEqual(self.writes[0]['sha'],'initial-sha');self.edit('Second revision');self.commit();self.assertEqual(self.writes[1]['sha'],'next-sha')
    def test_conflict_retains_draft(self):
        self.connect();self.edit('Conflict draft');self.page.evaluate('window.mock.fail=true');self.commit();p=self.page;self.assertIn('409',p.locator('#status').inner_text());self.assertEqual(p.locator('[data-field=title]').input_value(),'Conflict draft');self.assertFalse(p.locator('#save').is_enabled());self.assertTrue(p.locator('#export').is_enabled());self.assertIn('Uncommitted',p.locator('#origin').inner_text())
    def test_config_lock_and_token(self):
        self.connect();self.edit('Draft');p=self.page;p.locator('#branch').fill('other');self.assertFalse(p.locator('#save').is_enabled());p.locator('#branch').fill('main');self.assertTrue(p.locator('#save').is_enabled());p.locator('#disconnect').click();self.assertFalse(p.locator('#save').is_enabled());self.assertEqual(p.locator('[data-field=title]').input_value(),'Draft')
    def test_multiple_sources_and_invalid_alias(self):
        self.connect();p=self.page;p.get_by_role('button',name='Implementations',exact=True).click();p.get_by_role('button',name='Add implementation').click();p.locator('[data-field=kind]').select_option('observable');p.locator('[data-field=url]').fill('https://observablehq.com/@example/one');p.get_by_role('button',name='Add implementation').click();p.locator('[data-field=kind]').nth(1).select_option('local-html');p.locator('[data-field=filename]').nth(1).fill('test.html');p.get_by_role('button',name='Publication',exact=True).click();p.locator('[data-field=alias]').fill('a/b');p.locator('#validate').click();self.assertIn('invalid alias',p.locator('#status').inner_text());p.locator('[data-field=alias]').fill('s01');self.commit();self.assertEqual(len(self.remote['explorations'][0]['implementations']),2)
    def test_migration_and_import(self):
        self.remote['schemaVersion']=1
        for r in self.remote['explorations']:r.pop('implementations')
        self.remote['explorations'][0].update(sourceType='observable',sourceUrl='https://observablehq.com/@example/one',sourceFilename='one.js',version='3',custom='preserve')
        self.connect();p=self.page;self.assertIn('migrated',p.locator('#status').inner_text());self.assertTrue(p.locator('#save').is_enabled());self.commit();self.assertEqual(self.remote['schemaVersion'],2);r=self.remote['explorations'][0];self.assertEqual(r['implementations'][0]['filename'],'one.js');self.assertEqual(r['custom'],'preserve');draft=json.loads(json.dumps(self.remote));draft['explorations'][0]['title']='Imported draft';p.locator('#file').set_input_files({'name':'draft.json','mimeType':'application/json','buffer':json.dumps(draft).encode()});p.wait_for_function("()=>document.querySelector('#heading').textContent==='Imported draft'");self.commit();self.assertEqual(self.remote['explorations'][0]['title'],'Imported draft')
    def test_mobile_and_filters(self):
        p=self.page;p.set_viewport_size({'width':390,'height':844});p.locator('#filter').select_option('concept');self.assertIn('1 of 3',p.locator('#match').inner_text());self.assertTrue(p.evaluate('document.documentElement.scrollWidth <= innerWidth'));p.locator('#filter').select_option('');p.locator('#search').fill('Chladni');self.assertIn('1 of 3',p.locator('#match').inner_text())
    def test_duplicate_alias_and_export(self):
        self.connect();p=self.page;p.get_by_role('button',name='Publication',exact=True).click();p.locator('[data-field=alias]').fill('s01');p.locator('#list button').nth(1).click();p.locator('[data-field=alias]').fill('S01');p.locator('#validate').click();self.assertIn('duplicate alias',p.locator('#status').inner_text());with_download=p.expect_download();
        with with_download as event:p.locator('#export').click()
        self.assertEqual(event.value.suggested_filename,'registry-draft-invalid.json')
    def test_malformed_import_keeps_data(self):
        p=self.page;p.locator('#file').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':b'{"schemaVersion":2,"explorations":[null]}'});p.wait_for_function("()=>document.querySelector('#status').textContent.includes('must be an object')");self.assertIn('3 of 3',p.locator('#match').inner_text())
    def test_change_request_round_trip(self):
        self.connect();p=self.page;p.get_by_role('button',name='Changes',exact=True).click();p.locator('#newChange').fill('Adjust touch sensitivity');p.locator('#addChange').click();p.locator('#pendingOnly').check();self.assertIn('1 of 3',p.locator('#match').inner_text());p.locator('[data-field=status]').select_option('ready-for-review');p.locator('[data-field=resolution]').fill('Revised touch control');self.commit();c=self.remote['explorations'][0]['changeRequests'][0];self.assertEqual(c['id'],'test-first-001');self.assertEqual(c['status'],'ready-for-review');self.assertEqual(c['resolution'],'Revised touch control');p.locator('[data-field=status]').select_option('accepted');self.assertIn('0 of 3',p.locator('#match').inner_text());self.commit();self.assertEqual(self.remote['explorations'][0]['changeRequests'][0]['status'],'accepted')
    def test_preview_controls_and_isolation(self):
        p=self.page;p.route('https://equalsharepress.github.io/**',lambda route:route.fulfill(body='<!doctype html><p>Preview</p>',content_type='text/html'));p.route('http://127.0.0.1:8765/**',lambda route:route.fulfill(body='<!doctype html><p>Local</p>',content_type='text/html'));p.locator('#list button').nth(1).click();p.get_by_role('button',name='Preview',exact=True).click();f=p.locator('#previewFrame');self.assertEqual(f.get_attribute('sandbox'),'allow-scripts');self.assertEqual(f.get_attribute('referrerpolicy'),'no-referrer');self.assertEqual(f.get_attribute('src'),'https://equalsharepress.github.io/special-functions/explorations/chladni-plate.html');p.locator('#previewSize').select_option('360x800');self.assertEqual(f.get_attribute('width'),'360');p.locator('#previewRotate').click();self.assertEqual(f.get_attribute('width'),'800');p.locator('#previewSource').select_option('local');self.assertEqual(f.get_attribute('src'),'http://127.0.0.1:8765/explorations/chladni-plate.html');self.assertEqual(p.locator('#previewOpen').get_attribute('rel'),'noopener noreferrer');p.locator('#newChange').fill('Preview observation');p.locator('#addChange').click();self.assertEqual(f.get_attribute('width'),'800');p.get_by_role('button',name='Changes',exact=True).click();self.assertEqual(p.locator('[data-field=description]').input_value(),'Preview observation')
    def test_common_changes_and_qr(self):
        self.connect();p=self.page;p.locator('#commonChanges').click();p.locator('#newChange').fill('Use consistent menus');p.locator('#addChange').click();self.assertIn('collection-001',p.locator('#editor').inner_text());self.commit();self.assertEqual(self.remote['commonChangeRequests'][0]['description'],'Use consistent menus');p.locator('#list button').nth(1).click();p.route('https://equalsharepress.github.io/**',lambda route:route.fulfill(body='<!doctype html><p>Preview</p>',content_type='text/html'));p.get_by_role('button',name='Preview',exact=True).click();self.assertEqual(p.locator('#previewQR svg').count(),1);p.locator('#previewSource').select_option('local');self.assertEqual(p.locator('#previewQR svg').count(),0);self.assertIn('localhost',p.locator('#previewQR').inner_text())
if __name__=='__main__':unittest.main(verbosity=2)
