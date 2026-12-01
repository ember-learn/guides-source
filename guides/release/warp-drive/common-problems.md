This page lists problems that developers often have when they start with WarpDrive.
Each problem starts with what you see, then gives the cause and the fix.
The examples use the blog app from the other WarpDrive guides.

Some of the errors on this page are development-only checks.
In a production build, the same mistake can fail with no error.

### `Signal hooks not configured`

The cause is a missing import.
WarpDrive does not know how to tell Ember that a record changed.
Templates can also show old values without this error.

Add this import to the top of `app/app.js`:

```javascript {data-filename=app/app.js}
import '@warp-drive/ember/install';
```

New apps already have it.
Apps that added WarpDrive by hand often do not.
See [WarpDrive and Ember](../warp-drive-and-ember/#toc_reactivity).

### `No schema defined for post`

The store got a record of the type `post`, but it has no schema for that type.
There are two common causes:

- The schema is not in the `schemas` option of the store. Add it, as shown in [Defining Schemas](../schemas/#toc_registering-a-schema).
- The server sends a different type, such as `posts` or `blog_post`. The `type` in the response must be equal to the `type` of the schema. If you cannot change the server, convert the type in a [handler](../normalizing-responses/).

### `No field named title on post`

Your code reads a field that the schema does not list.
A record has only the fields of its schema, plus `id`.

Check the spelling of the field.
If the server sends the value, add the field to the schema.
If the server uses a different name, add a `sourceKey`, as shown in [Defining Schemas](../schemas/#toc_different-field-names).

### `Cannot set title on post because the ReactiveResource is not editable`

Records from the server are immutable, so you cannot set their fields.
Check out an editable copy, change the copy, and save it with a request:

```javascript
import { checkout } from '@warp-drive/core/reactive';

const editable = await checkout(post);
editable.title = 'A new title';
```

See [Creating, Updating and Deleting](../creating-updating-and-deleting-records/#toc_updating-records).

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

### A New Record Does Not Show in a List

The store updates a list after a create only if it knows that the list holds records of that type.
Make sure that the builder of the list sets these two properties:

```javascript
op: 'query',
cacheOptions: { types: ['post'] },
```

If you render the list with `<Request>`, also pass `@autorefresh={{true}}`.
See [Lists After a Create](../creating-updating-and-deleting-records/#toc_lists-after-a-create).

### The App Does Not Ask the Server Again

The store caches the response of each `GET` request by its URL.
If it has a response that is not stale, it does not send the request again.

To always ask the server, set `reload` in the `cacheOptions` of the request:

```javascript
cacheOptions: { reload: true },
```

To show the cached response and ask the server in the background, set `backgroundReload: true`.
To change when responses become stale, read the [WarpDrive caching guide](https://warp-drive.io/guides/the-manual/caching/).

### Two Requests for the Same List Are Cached Apart

Each URL is a different request.
For example, `/posts?tag=ember&sort=title` and `/posts?sort=title&tag=ember` have their own cache entries.
Make query params with `buildQueryParams`, which sorts them, so equal params always make equal URLs.
See [Querying for Multiple Records](../finding-records/#toc_querying-for-multiple-records).

### A Comparison of IDs Is False

WarpDrive keeps every ID as a string.
`post.id === 1` is false, but `post.id === '1'` is true.
Give IDs as strings to builders and to `peekRecord`, such as `peekRecord('post', '1')`.
Route params are already strings.

### A Relationship Is Empty

The response did not tell the cache what the relationship holds.
For each relationship, the server must send related data, a `links.related` URL, or both.

To load the related records with the parent, add `include` to the builder:

```javascript
findRecord('post', id, { include: ['comments'] });
```

See [Relationship Data from the Server](../relationships/#toc_relationship-data-from-the-server).

### An Example Uses `Model`, `@attr`, or an Adapter

The example is for LegacyMode, the older API of WarpDrive and EmberData.
Many blog posts, addons, and answers online use it.
The WarpDrive documentation marks these pages as _legacy_.

These guides use schemas, builders, and handlers instead.
This table shows what replaces each older API:

| Older API | Replacement |
| --- | --- |
| `Model` class with `@attr` | [Schema](../schemas/) with `field` |
| `@belongsTo` and `@hasMany` | [Relationship fields](../relationships/) |
| `store.findRecord`, `store.findAll`, `store.query` | [A builder](../finding-records/) and `store.request` |
| `store.createRecord` and `record.save()` | [A create request](../creating-updating-and-deleting-records/#toc_creating-records) |
| Adapter | [Request handlers](../request-handlers/) and builders |
| Serializer | [A normalizing handler](../normalizing-responses/) |

To move an existing app, read the [WarpDrive migration guide](https://warp-drive.io/guides/the-manual/misc/migrating/).

## Learning More

The [Debugging](https://warp-drive.io/guides/the-manual/debugging/) guide of WarpDrive shows how to inspect the store and the requests of your app.
