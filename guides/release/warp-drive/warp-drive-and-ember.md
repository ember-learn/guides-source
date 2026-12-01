Ember and WarpDrive are two separate projects.
Ember gives your app routes, services, components, and autotracking.
WarpDrive gives your app a store that makes requests, caches the responses, and gives you records.

This guide shows where the line between the two projects is.
When you know which project owns an API, you know which documentation to read.

## The Packages

New Ember apps install these WarpDrive packages:

| Package | What it does | What you import from it |
| --- | --- | --- |
| `@warp-drive/core` | The store, the request pipeline, and reactive records | `useRecommendedStore`, and `withDefaults` and `checkout` from `@warp-drive/core/reactive` |
| `@warp-drive/json-api` | A cache that understands the JSON:API format | `JSONAPICache` |
| `@warp-drive/utilities` | General builders and URL helpers | `findRecord` and `query` from `@warp-drive/utilities/json-api`, `buildBaseURL`, `buildQueryParams` |
| `@warp-drive/ember` | The connection between WarpDrive and Ember | `@warp-drive/ember/install`, `<Request>`, `<Await>`, `getRequestState` |

Everything else comes from Ember.
For example, `Route`, `service`, `@tracked`, and `Component` come from `ember-source` and `@glimmer/*` packages.

Only `@warp-drive/ember` knows about Ember.
The other packages work in any JavaScript app.
For this reason, the WarpDrive documentation often shows examples for React and other frameworks next to the Ember examples.

You can also see a fifth package in older apps: `@warp-drive/legacy`.
It brings back the `Model` classes, adapters, and serializers of EmberData.
These guides do not use it.
The WarpDrive documentation marks the pages for these older APIs as _legacy_.

## Where Ember and WarpDrive Meet

### The Store Service

The store is an Ember [service](../../services/).
New apps include it in `app/services/store.js`:

```javascript {data-filename=app/services/store.js}
import { useRecommendedStore } from '@warp-drive/core';
import { JSONAPICache } from '@warp-drive/json-api';

const Store = useRecommendedStore({
  cache: JSONAPICache,
  handlers: [
    // -- your handlers here
  ],
  schemas: [
    // -- your schemas here
  ],
});

export default Store;
```

`useRecommendedStore` comes from WarpDrive.
The file name comes from Ember.
Because the file is `app/services/store.js`, Ember registers the class as the `store` service.
Routes and components get it with `@service store`.

### Reactivity

WarpDrive records are reactive.
When a field changes, Ember updates every template that shows it.

WarpDrive does not know about Ember's autotracking on its own.
This import at the top of `app/app.js` connects the two:

```javascript {data-filename=app/app.js}
import '@warp-drive/ember/install';
```

New apps already have this import.

### Routes

A route's `model` method can return records from the store:

```javascript {data-filename=app/routes/posts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPosts } from 'my-app/builders/post';

export default class PostsRoute extends Route {
  @service store;

  async model() {
    const { content } = await this.store.request(getPosts());
    return content.data;
  }
}
```

The router, the `model` method, and the loading and error substates come from Ember.
The [Routing](../../routing/specifying-a-routes-model/) guides teach them.
The `store.request` call and the `getPosts` builder come from WarpDrive.

### Components

The `<Request>` component from `@warp-drive/ember` renders a request in a template.
It shows a loading state, an error state, or the content.
The [Finding Records](../finding-records/#toc_rendering-a-request) guide shows how to use it.

## The Files in Your App

A WarpDrive app has these files:

| File | What it holds |
| --- | --- |
| `app/services/store.js` | The store, with the cache, schemas, and handlers |
| `app/schemas/*.js` | One schema for each type of record |
| `app/builders/*.js` | One function for each request that your app makes |
| `app/handlers/*.js` | Code that runs for every request, such as an `Authorization` header |
| `app/transformations/*.js` | Code that converts field values, such as a date string to a `Date` |

Ember looks up services by name, so the store must be in `app/services/`.
Ember does not look up the other files.
You import each one where you use it, so the folder names are only a convention.

## The Path of a Request

Every request goes through the same steps.
Here is what happens when a route calls `this.store.request(getPost('1'))`:

1. The `getPost` builder returns a request object, such as `{ url: '/posts/1', method: 'GET' }`.
2. The store looks in its cache. If it has a response for the same request, and the response is not stale, the store uses it. Steps 3 to 5 do not occur.
3. Your handlers run, in the order of the `handlers` option. They can change the request.
4. WarpDrive sends the request with `fetch`.
5. The cache stores the response. It stores each record in the response by its type and ID.
6. The promise from `store.request` resolves to a document. The records are in `content.data`.
7. Your template shows the records. When a record changes later, the template updates.

Because every request takes this path, a handler that adds a header changes every request in your app.
The [Request Handlers](../request-handlers/) guide shows how to write one.

## Apps Without WarpDrive

You do not have to use WarpDrive.
To make a new app without it, run:

```bash
ember new my-app --no-ember-data
```

The flag keeps the old name of the library.

Then load data with `fetch` or with another library.
The [Making API Requests](../../in-depth-topics/making-api-requests/) guide shows how.

## Learning More

- [Installation](https://warp-drive.io/guides/installation/) and [Configuration](https://warp-drive.io/guides/configuration/) in the WarpDrive guides show the setup for apps that do not come from `ember new`.
- [Making Requests](https://warp-drive.io/guides/the-manual/requests/) explains the request pipeline in depth.
- The [`@warp-drive/ember` API documentation](https://warp-drive.io/api/@warp-drive/ember/) lists every Ember component and function.
