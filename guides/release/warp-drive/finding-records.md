You load records with `store.request()`.
You pass it a request object, and you get back the response.

A _builder_ is a function that returns a request object.
Give every request in your app its own builder, with a name that says what the request is for.
Keep the builders in one folder, such as `app/builders/`.
The rest of your app then calls a builder, and does not need to know the URLs of your API.

WarpDrive has tools to write builders with:

- `@warp-drive/utilities/json-api` has general builders, such as `findRecord`. Call them inside your own builders.
- `@warp-drive/utilities` has `buildBaseURL` and `buildQueryParams`, which make URLs.

To make `store` available, [inject the `store` service](../#toc_injecting-the-store).
The examples in this guide also need the `JsonApiHandler` from
[Request Handlers](../request-handlers/#toc_content-type), which adds the JSON:API headers to each request.

### Retrieving a Single Record

Use the [`findRecord`](https://warp-drive.io/api/@warp-drive/utilities/json-api/functions/findRecord) builder to load one record by its type and ID:

```javascript {data-filename=app/builders/post.js}
import { findRecord } from '@warp-drive/utilities/json-api';

/** GET /posts/:id */
export function getPost(id) {
  return findRecord('post', id);
}
```

```javascript {data-filename=app/routes/post.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPost } from 'my-app/builders/post';

export default class PostRoute extends Route {
  @service store;

  async model(params) {
    const { content } = await this.store.request(
      getPost(params.post_id),
    );
    return content.data;
  }
}
```

`store.request()` returns a promise.
The promise resolves with an object that has a `content` property.
`content` is the response document, and `content.data` is the record.

If the store already has a fresh response for the same request, it does not ask the server again.
It resolves with the cached record.

To also load related records in the same request, pass the `include` option in the builder:

```javascript {data-filename=app/builders/post.js}
/** GET /posts/:id?include=comments */
export function getPostWithComments(id) {
  return findRecord('post', id, { include: ['comments'] });
}
```

Use `store.peekRecord()` to get a record that is already in the store, without a network request:

```javascript
let post = this.store.peekRecord('post', '1'); // => no network request
```

`peekRecord` returns `null` if the store does not have the record.

### Retrieving Multiple Records

A builder for a list is a function that returns the request object directly:

```javascript {data-filename=app/builders/post.js}
import { buildBaseURL } from '@warp-drive/utilities';

/** GET /posts */
export function getPosts() {
  return {
    url: buildBaseURL({ resourcePath: 'posts' }),
    method: 'GET',
    op: 'query',
    cacheOptions: { types: ['post'] },
  };
}
```

`buildBaseURL` makes the URL from the `host` and `namespace` of your app and the `resourcePath`.

The last two properties register the request as a list of posts.
When your app creates a post, the store marks each registered list as stale.
A list without `cacheOptions.types` does not learn about new records.

```javascript
import { getPosts } from 'my-app/builders/post';

const { content } = await this.store.request(getPosts());
const posts = content.data;
```

`content.data` is an array of records.
You can use it like any other JavaScript array, such as `posts[0]` or `posts.length`.

### Rendering a Request

The `<Request>` component sends a request and renders a block for each state of it.
Pass the result of a builder as `@query`:

```gjs {data-filename=app/components/post-list.gjs}
import { Request } from '@warp-drive/ember';
import { getPosts } from 'my-app/builders/post';

<template>
  <Request
    @query={{(getPosts)}}
    @autorefresh={{true}}
    @autorefreshBehavior="refresh"
  >
    <:loading>
      <p>Loading...</p>
    </:loading>

    <:content as |content|>
      <ul>
        {{#each content.data as |post|}}
          <li>{{post.title}}</li>
        {{/each}}
      </ul>
    </:content>

    <:error as |error|>
      <p>{{error.message}}</p>
    </:error>
  </Request>
</template>
```

`(getPosts)` calls the builder from the template.

With `@autorefresh={{true}}`, the component sends the request again when the store marks it as stale.
With `@autorefreshBehavior="refresh"`, the current list stays on screen until the new response arrives.
Use these two arguments for each list, so that the list shows records that your app creates later.

If two components render the same request, the store sends one network request and answers both.
You do not need to load data in one place and pass it down.

A route can also start the request, and pass it to the template without `await`.
Return it inside an object, because the router waits for a promise that `model()` returns directly:

```javascript {data-filename=app/routes/posts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPosts } from 'my-app/builders/post';

export default class PostsRoute extends Route {
  @service store;

  model() {
    return { posts: this.store.request(getPosts()) };
  }
}
```

In the template, pass it as `@request` in place of `@query`:

```handlebars
<Request
  @request={{@model.posts}}
  @autorefresh={{true}}
  @autorefreshBehavior="refresh"
>
  ...
</Request>
```

### Querying for Multiple Records

To filter a list, add query params to the URL with `buildQueryParams`.

For example, this builder loads the posts with a given tag:

```javascript {data-filename=app/builders/post.js}
import { buildBaseURL, buildQueryParams } from '@warp-drive/utilities';

/** GET /posts?tag=:tag */
export function getPostsByTag(tag) {
  const url = buildBaseURL({ resourcePath: 'posts' });

  return {
    url: `${url}?${buildQueryParams({ tag })}`,
    method: 'GET',
    op: 'query',
    cacheOptions: { types: ['post'] },
  };
}
```

```javascript
import { getPostsByTag } from 'my-app/builders/post';

// GET /posts?tag=ember
const { content } = await this.store.request(getPostsByTag('ember'));
const emberPosts = content.data;
```

The store caches the response for each URL.
A request with different query params is a different request, so it has its own cache entry.
`buildQueryParams` sorts the params, so the same params always make the same URL.

To read query params from the URL of your app, see the [query parameters](../../routing/query-params/) guide.

### Querying for a Single Record

Some APIs have endpoints that do not follow the JSON:API URL conventions.
For example, your API can have an endpoint for the user who is logged in:

```text
GET /api/current-user

{
  "data": {
    "type": "user",
    "id": "1234",
    "attributes": {
      "firstName": "Zoey",
      "lastName": "Tomster"
    }
  }
}
```

A builder for this endpoint only needs a `url` and a `method`:

```javascript {data-filename=app/builders/user.js}
/** GET /api/current-user */
export function getCurrentUser() {
  return {
    url: '/api/current-user',
    method: 'GET',
  };
}
```

```javascript
import { getCurrentUser } from 'my-app/builders/user';

const { content } = await this.store.request(getCurrentUser());
const user = content.data;
console.log(`Currently logged in as ${user.fullName}`);
```

The response goes into the cache like any other response.
The record in `content.data` is the same object that a request for the user `1234` returns.


### Handling Errors

If the server responds with an error, the promise from `store.request()` rejects.
The error has a `content` property with the body of the response:

```javascript
try {
  const { content } = await this.store.request(getPost('1'));
  return content.data;
} catch (error) {
  // error.content is the error document from the server
  console.error(error.content?.errors);
}
```

In a route, you can let the error go up to the router instead.
Ember then shows your [error substate](../../routing/loading-and-error-substates/).
The `<Request>` component renders its `<:error>` block.

## Learning More

- [Builders](https://warp-drive.io/guides/the-manual/requests/builders) in the WarpDrive guides explains how to write builders, and how the store makes cache keys for requests.
- [Using the Response](https://warp-drive.io/guides/the-manual/requests/using-the-response) shows what else a document holds.
- [Reactive Control Flow](https://warp-drive.io/guides/the-manual/reactivity/control-flow) shows more ways to render requests, such as `getRequestState`.
