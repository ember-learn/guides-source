This page lists problems that Ember developers often have when they start with WarpDrive.
Each problem starts with what you see, then gives the cause and the fix.

### `Signal hooks not configured`

The cause is a missing import.
WarpDrive does not know how to tell Ember that a record changed.

Add this import to the top of `app/app.js`:

```javascript {data-filename=app/app.js}
import '@warp-drive/ember/install';
```

New apps already have it.
Apps that added WarpDrive by hand often do not.
See [Reactivity](../setting-up-the-store/#toc_reactivity).

### The Template Shows Nothing

`store.request()` resolves to an object with the document in `content`.
The records are in `content.data`, not in the object itself.

If a route returns the whole result, `{{#each @model as |post|}}` has nothing to loop over.
Return `content.data` from the `model` method:

```javascript
async model() {
  const { content } = await this.store.request(getPosts());
  return content.data;
}
```

See [Loading Records](../requests-in-routes/#toc_loading-records).

### A New Record Does Not Show in a List

A list on the screen does not load again on its own after your app creates a record.
Render the list with `<Request>`, and pass `@autorefresh={{true}}`.
The builder of the list must also say which types of records the list holds.
See [Lists After a Change](../requests-in-components/#toc_lists-after-a-change).

### The Route Does Not Ask the Server Again

The store caches the response of each request.
If it has a response that is not stale, the `model` method gets the cached records, and the server gets no request.
See [Cached Responses](../requests-in-routes/#toc_cached-responses).

### `Cannot set title on post because the ReactiveResource is not editable`

Records from the server are immutable, so a form cannot set their fields.
Give the form an editable copy from `checkout()`.
See [Saving Changes](../requests-in-components/#toc_saving-changes).

### An Example Uses `Model`, `@attr`, or an Adapter

The example is for LegacyMode, the older API of WarpDrive and EmberData.
Many blog posts, addons, and answers online use it.
The WarpDrive documentation marks these pages as _legacy_.

This table shows what replaces each older API:

| Older API | Replacement |
| --- | --- |
| `Model` class with `@attr`, `@belongsTo`, and `@hasMany` | [Schemas](https://warp-drive.io/guides/the-manual/schemas/) |
| `store.findRecord`, `store.findAll`, `store.query` | A [builder](https://canary.warp-drive.io/guides/the-manual/requests/builders) and `store.request` |
| `record.save()` | A request with an editable copy, as shown in [Saving Changes](../requests-in-components/#toc_saving-changes) |
| `store.createRecord` | A request that sends the new record to the server, as shown in the [TodoMVC tutorial](https://canary.warp-drive.io/guides/tutorials/todomvc/) |
| Adapter and serializer | [Handlers](https://warp-drive.io/guides/the-manual/requests/handlers) |

To move an existing app, read the [WarpDrive migration guide](https://warp-drive.io/guides/the-manual/misc/migrating/).

## Learning More

The [Debugging](https://warp-drive.io/guides/the-manual/debugging/) guide of WarpDrive shows how to inspect the store and the requests of your app.
