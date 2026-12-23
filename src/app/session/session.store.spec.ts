import { TestBed } from '@angular/core/testing';
import { SessionStore, THEME_KEY, USER_KEY } from './session.store';

/** A new injector over the same localStorage is what a page reload looks like to the store. */
function openSession() {
  TestBed.resetTestingModule();
  const store = TestBed.inject(SessionStore);
  TestBed.tick();
  return store;
}

const appliedTheme = () => document.documentElement.dataset['theme'];

describe('SessionStore', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts as the coordinator with the light theme', () => {
    const store = openSession();
    expect(store.user().name).toBe('M. Vance');
    expect(store.isCoordinator()).toBe(true);
    expect(appliedTheme()).toBe('light');
  });

  it('switches the user and remembers it', () => {
    openSession().signInAs('r-chen');
    const store = openSession();
    expect(store.user()).toEqual({ id: 'r-chen', name: 'S. Chen', role: 'researcher' });
    expect(store.isCoordinator()).toBe(false);
  });

  it('ignores unknown users, also when they come from the storage', () => {
    localStorage.setItem(USER_KEY, '"someone-else"');
    const store = openSession();
    store.signInAs('nobody');
    expect(store.user().id).toBe('u-vance');
  });

  it('applies the theme to the document and remembers it', () => {
    const store = openSession();
    expect(localStorage.getItem(THEME_KEY)).toBeNull();

    store.toggleTheme();
    TestBed.tick();
    expect(appliedTheme()).toBe('dark');

    expect(openSession().theme()).toBe('dark');
  });
});
