import { googleSignInUrl, personLabel, readGoogleReply } from '../src/domain/googleAuth';

const TOKEN = 'aaa.bbb-ccc.ddd_eee';

describe('Google sign-in addresses', () => {
  it('builds the sign-in page address with the return address escaped', () => {
    expect(googleSignInUrl('demo.firebaseapp.com', 'exp://192.168.1.5:8081/--/account', 'abc-123')).toBe(
      'https://demo.firebaseapp.com/signin.html?return=exp%3A%2F%2F192.168.1.5%3A8081%2F--%2Faccount&state=abc-123',
    );
  });

  it('reads the token only from a reply to this request', () => {
    expect(readGoogleReply(`saakh://account#id_token=${TOKEN}&state=abc-123`, 'abc-123')).toBe(TOKEN);
    expect(readGoogleReply(`http://localhost:8081/account?x=1#state=abc-123&id_token=${TOKEN}`, 'abc-123')).toBe(TOKEN);
    expect(readGoogleReply(`saakh://account#id_token=${TOKEN}&state=someone-else`, 'abc-123')).toBeNull();
    expect(readGoogleReply(`saakh://account#id_token=${TOKEN}`, 'abc-123')).toBeNull();
    expect(readGoogleReply(`saakh://account#id_token=${TOKEN}&state=`, '')).toBeNull();
    expect(readGoogleReply('saakh://account#error=cancelled&state=abc-123', 'abc-123')).toBeNull();
    expect(readGoogleReply('saakh://account#id_token=not a token&state=abc-123', 'abc-123')).toBeNull();
    expect(readGoogleReply('saakh://account#id_token=%E0%A4%A&state=abc-123', 'abc-123')).toBeNull();
    expect(readGoogleReply(`saakh://account?id_token=${TOKEN}&state=abc-123`, 'abc-123')).toBeNull();
  });

  it('labels a person by number, then by Google address', () => {
    expect(personLabel({ phone: '919000000001', email: 'a@example.com' })).toBe('+919000000001');
    expect(personLabel({ phone: null, email: 'a@example.com' })).toBe('a@example.com');
    expect(personLabel(null)).toBe('');
  });
});
