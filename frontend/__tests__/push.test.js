import { pushDestination } from '../src/domain/push';

describe('push notification destinations', () => {
  it('opens only the screens a notification is allowed to', () => {
    expect(pushDestination({ kind: 'entry', path: '/party/0b9c2f6e-1d2a-4c3b-9e8f-aaaaaaaaaaaa' })).toBe('/party/0b9c2f6e-1d2a-4c3b-9e8f-aaaaaaaaaaaa');
    expect(pushDestination({ path: '/account' })).toBe('/account');
    expect(pushDestination({ path: '/' })).toBeNull();
    expect(pushDestination({ path: '/party/../backup' })).toBeNull();
    expect(pushDestination({ path: 'https://evil.example' })).toBeNull();
    expect(pushDestination({ path: '/trash' })).toBeNull();
    expect(pushDestination(undefined)).toBeNull();
  });
});
