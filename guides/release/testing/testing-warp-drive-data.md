You can test [WarpDrive](../../warp-drive/) schemas, derivations, and handlers in unit tests.
The examples on this page test the blog app that the WarpDrive guides build.
Unit tests use the `setupTest` helper.
They do not render anything.

In each test, get the real store with `this.owner.lookup('service:store')`.
The store has the schemas, derivations, and handlers of your app, so the test checks your real setup.

## Testing Derived Fields

The blog app from the [WarpDrive guides](../../warp-drive/) has a `user` schema.
Its derived field, `fullName`, combines `firstName` and `lastName`.
The schema and the derivation are in
[Defining Schemas](../../warp-drive/schemas/#toc_derived-fields).

The test puts a user in the store with `store.push`, as a response from the server does.
Then it pushes a new last name and checks that `fullName` follows:

```javascript {data-filename=tests/unit/schemas/user-test.js}
import { module, test } from 'qunit';
import { setupTest } from 'my-app-name/tests/helpers';

module('Unit | Schema | user', function (hooks) {
  setupTest(hooks);

  test('fullName follows the name fields', function (assert) {
    const store = this.owner.lookup('service:store');

    const user = store.push({
      data: {
        type: 'user',
        id: '1',
        attributes: { firstName: 'Zoey', lastName: 'Tomster' },
        relationships: { profile: { data: null } },
      },
    });

    assert.strictEqual(user.fullName, 'Zoey Tomster');

    store.push({
      data: { type: 'user', id: '1', attributes: { lastName: 'Zomster' } },
    });

    assert.strictEqual(user.fullName, 'Zoey Zomster');
  });
});
```

## Testing Records Loaded from the Server

Records from the server are immutable, and they can have relationships.
To test them, push a JSON:API document into the store with `store.push`.
`push` returns the records.
No network request happens.

In the blog app, each user has one profile.
The two schemas are in [Relationships](../../warp-drive/relationships/#toc_one-to-one).
This test checks that the relationship points to the right profile:

```javascript {data-filename=tests/unit/schemas/user-profile-test.js}
import { module, test } from 'qunit';
import { setupTest } from 'my-app-name/tests/helpers';

module('Unit | Schema | user profile', function (hooks) {
  setupTest(hooks);

  test('a user has a profile', function (assert) {
    const store = this.owner.lookup('service:store');

    const user = store.push({
      data: {
        type: 'user',
        id: '1',
        attributes: { firstName: 'Zoey', lastName: 'Tomster' },
        relationships: {
          profile: { data: { type: 'profile', id: '1' } },
        },
      },
      included: [
        {
          type: 'profile',
          id: '1',
          attributes: { bio: 'Ember mascot' },
          relationships: {
            user: { data: { type: 'user', id: '1' } },
          },
        },
      ],
    });

    assert.strictEqual(user.profile.bio, 'Ember mascot');
    assert.strictEqual(user.profile.user, user);
  });
});
```

## Testing Edits

To test code that edits a loaded record, check out an editable copy, as your app does:

```javascript {data-filename=tests/unit/schemas/user-edit-test.js}
import { module, test } from 'qunit';
import { setupTest } from 'my-app-name/tests/helpers';
import { checkout } from '@warp-drive/core/reactive';

module('Unit | Schema | user editing', function (hooks) {
  setupTest(hooks);

  test('edits only show on the editable copy', async function (assert) {
    const store = this.owner.lookup('service:store');

    const user = store.push({
      data: {
        type: 'user',
        id: '1',
        attributes: { firstName: 'Zoey', lastName: 'Tomster' },
        relationships: { profile: { data: null } },
      },
    });
    const editable = await checkout(user);

    editable.firstName = 'Tomster';

    assert.strictEqual(editable.firstName, 'Tomster');
    assert.strictEqual(user.firstName, 'Zoey');
  });
});
```

## Testing Handlers

A handler is an object with a `request` method.
You can call it directly with a request and a `next` function.
Use `assert.step` to record what reaches `next`:

```javascript {data-filename=tests/unit/handlers/json-suffix-test.js}
import { module, test } from 'qunit';
import { JsonSuffixHandler } from 'my-app-name/handlers/json-suffix';

module('Unit | Handler | json-suffix', function () {
  test('it adds .json to the url', async function (assert) {
    const context = { request: { url: '/api/posts', method: 'GET' } };

    await JsonSuffixHandler.request(context, (request) => {
      assert.step(request.url);
      return Promise.resolve({ content: null });
    });

    assert.verifySteps(['/api/posts.json']);
  });
});
```

To check how your app behaves with a real server response, write an
[application test](../testing-application/) instead.
Application tests run the whole request chain.

_WarpDrive has extensive tests of its own, so you do not need to test that relationships or the cache work.
Test the schemas, derivations, transformations, and handlers that you write._

To learn more, read [Testing](https://canary.warp-drive.io/guides/the-manual/testing/) in the WarpDrive guides.
It shows how to record real responses from your API and replay them in tests.
