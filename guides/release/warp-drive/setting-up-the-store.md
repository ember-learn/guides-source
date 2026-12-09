New Ember apps come with WarpDrive set up.
This guide shows the parts of the setup that connect WarpDrive to Ember, so that you know where each one lives.

## Reactivity

WarpDrive records are reactive.
When a field of a record changes, Ember updates every template that shows it.

WarpDrive does not know about Ember's [autotracking](../../in-depth-topics/autotracking-in-depth/) on its own.
This import at the top of `app/app.js` connects the two:

```javascript {data-filename=app/app.js}
import '@warp-drive/ember/install';
```

New apps already have this import.
If you add WarpDrive to an existing app, add the import yourself.
Without it, WarpDrive throws the error `Signal hooks not configured`.

## The Store Service

Your app asks the _store_ for data.
The store makes requests, keeps the responses in its cache, and gives you records.

The store is an Ember [service](../../services/).
New apps include it in `app/services/store.js`:

```javascript {data-filename=app/services/store.js}
import { useRecommendedStore } from '@warp-drive/core';
import { JSONAPICache } from '@warp-drive/json-api';
import { PostSchema } from 'my-app/schemas/post';

const Store = useRecommendedStore({
  cache: JSONAPICache,
  schemas: [PostSchema],
});

export default Store;
```

`useRecommendedStore` comes from WarpDrive.
It makes a store class with the recommended defaults.
The file name comes from Ember.
Because the file is `app/services/store.js`, Ember registers the class as the `store` service.

The options of `useRecommendedStore` are WarpDrive concepts:

- `cache` sets the format of the data. `JSONAPICache` understands [JSON:API](https://jsonapi.org) documents. See [Caching](https://warp-drive.io/guides/the-manual/caching/).
- `schemas` lists a schema for each type of record, such as `PostSchema`. See [Schemas](https://warp-drive.io/guides/the-manual/schemas/).
- `handlers` lists code that runs for every request, such as code that adds an `Authorization` header. See [Handlers](https://warp-drive.io/guides/the-manual/requests/handlers).

The `PostSchema` in this example lists the fields of a blog post:

```javascript {data-filename=app/schemas/post.js}
import { withDefaults } from '@warp-drive/core/reactive';

export const PostSchema = withDefaults({
  type: 'post',
  fields: [
    { kind: 'field', name: 'title' },
    { kind: 'field', name: 'body' },
  ],
});
```

Every record of the type `post` has these fields, and you read them with dot notation, such as `post.title`.

For all the options of the store, read [Configuration](https://warp-drive.io/guides/configuration/) in the WarpDrive guides.

## Injecting the Store

Routes, components, and other services get the store with the [`service` decorator](https://api.emberjs.com/ember/release/functions/@ember%2Fservice/service):

```javascript {data-filename=app/routes/posts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class PostsRoute extends Route {
  @service store;
}
```

Because the store is a service, the whole app shares one store.
When two components ask for the same record, they get the same object.
When the record changes, both components update.

You can read more about service injection in the [Accessing Services](../../services/#toc_accessing-services) guide.

## The Files of a WarpDrive App

A WarpDrive app keeps its data code in these folders:

| Folder | What it holds | WarpDrive guide |
| --- | --- | --- |
| `app/services/store.js` | The store | [Configuration](https://warp-drive.io/guides/configuration/) |
| `app/schemas/` | One schema for each type of record | [Schemas](https://warp-drive.io/guides/the-manual/schemas/) |
| `app/builders/` | One function for each request that your app makes | [Builders](https://canary.warp-drive.io/guides/the-manual/requests/builders) |
| `app/handlers/` | Code that runs for every request | [Handlers](https://warp-drive.io/guides/the-manual/requests/handlers) |

Ember looks up services by name, so the store must be in `app/services/`.
Ember does not look up the other files.
You import each one where you use it, so the other folder names are only a convention.

For example, a builder is a function that returns the request object for one request:

```javascript {data-filename=app/builders/post.js}
import { findRecord } from '@warp-drive/utilities/json-api';

/** GET /posts/:id */
export function getPost(id) {
  return findRecord('post', id);
}
```

The next guides use builders such as `getPost` in routes and components.
