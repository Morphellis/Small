import {expect,test} from 'vitest';
import {contentSecurityPolicy} from '../../server/static';
test('inline script policy matches browser-normalized Windows line endings',()=>{
  expect(contentSecurityPolicy('<script>\r\nconst x=1;\r\n</script>')).toBe(contentSecurityPolicy('<script>\nconst x=1;\n</script>'));
  expect(contentSecurityPolicy('<script>const x=2;</script>')).not.toBe(contentSecurityPolicy('<script>const x=1;</script>'));
  expect(contentSecurityPolicy('').split(';').find(s=>s.trim().startsWith('script-src'))).not.toContain("'unsafe-inline'");
});
