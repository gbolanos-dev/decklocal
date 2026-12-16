import assert from "node:assert/strict";
import { test } from "node:test";
import { Controller, SETTINGS_KEY, type StorageAccess } from "../src/controller.js";

function storage(initial: string | null = null): StorageAccess & { value: string | null } {
  return { value: initial, getItem(key) { assert.equal(key, SETTINGS_KEY); return this.value; },
    setItem(key, value) { assert.equal(key, SETTINGS_KEY); this.value = value; } };
}

test("starts off; persists toggle and restores on the next plugin startup", () => {
  const saved = storage();
  let installs = 0, cleanups = 0;
  const install = () => { installs++; return () => { cleanups++; }; };
  const first = new Controller(saved, install, () => {});
  first.start();
  assert.equal(installs, 0);
  first.setEnabled(true);
  first.start();
  first.setEnabled(true);
  assert.equal(installs, 1);
  first.dispose(); first.dispose();
  assert.equal(cleanups, 1);
  const second = new Controller(saved, install, () => {});
  second.start();
  assert.equal(installs, 2);
  second.setEnabled(false);
  assert.equal(cleanups, 2);
  second.dispose();
  assert.equal(cleanups, 2);
});

test("malformed and inaccessible settings start off without throwing", () => {
  for (const raw of ["invalid", "null", '{"enabled":"true"}', "{}"] ) {
    const controller = new Controller(storage(raw), () => { throw new Error("must stay off"); }, () => {});
    controller.start();
    assert.equal(controller.getSnapshot().enabled, false);
    assert.ok(controller.getSnapshot().storageWarning);
  }
  const broken = new Controller({ getItem() { throw new Error("denied"); }, setItem() { throw new Error("denied"); } }, () => () => {}, () => {});
  broken.setEnabled(true);
  assert.equal(broken.getSnapshot().enabled, true);
  assert.match(broken.getSnapshot().storageWarning!, /couldn't be saved/);
  broken.dispose();
});

test("runtime failure cleans up once; explicit off/on retries", () => {
  let fail: (error: unknown) => void = () => {};
  let installs = 0, cleanups = 0;
  const controller = new Controller(storage(), callback => {
    fail = callback; installs++; return () => { cleanups++; };
  }, () => {});
  controller.setEnabled(true);
  fail(new Error("Steam changed"));
  assert.equal(cleanups, 1);
  assert.ok(controller.getSnapshot().error);
  controller.setEnabled(false);
  controller.setEnabled(true);
  assert.equal(installs, 2);
  assert.equal(controller.getSnapshot().error, null);
  controller.dispose();
  fail(new Error("late callback"));
  assert.equal(cleanups, 2);
});

test("initialization failure becomes a visible error", () => {
  const controller = new Controller(storage(), () => { throw new Error("no API"); }, () => {});
  controller.setEnabled(true);
  assert.ok(controller.getSnapshot().error);
  controller.dispose();
});

test("subscriptions are removable and no settings writes happen after unload", () => {
  const saved = storage();
  const controller = new Controller(saved, () => () => {}, () => {});
  let notifications = 0;
  const unsubscribe = controller.subscribe(() => { notifications++; });
  controller.setEnabled(true);
  unsubscribe();
  controller.setEnabled(false);
  assert.equal(notifications, 1);
  controller.dispose();
  controller.setEnabled(true);
  assert.equal(saved.value, '{"enabled":false}');
});
