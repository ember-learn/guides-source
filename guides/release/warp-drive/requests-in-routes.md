A route's [`model`](../../routing/specifying-a-routes-model/) method can load data with the store.
This guide shows the common ways to do it.

The examples use builders, such as `getPost`, from the `app/builders/` folder.
A builder is a function that returns a request object.
To learn how to write builders, read [Builders](https://canary.warp-drive.io/guides/the-manual/requests/builders) in the WarpDrive guides.

## Loading Records

Pass the result of a builder to `this.store.request()`:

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

`store.request()` returns a promise.
The promise resolves with an object that has a `content` property.
`content` is the response _document_, and `content.data` holds the records.

Return `content.data`, not the whole result.
Then the template loops over the records with `{{#each @model as |post|}}`.

While the promise is pending, Ember shows your [loading substate](../../routing/loading-and-error-substates/).
If the request fails, Ember shows your error substate.

## Dynamic Segments

Pass the [dynamic segment](../../routing/defining-your-routes/#toc_dynamic-segments) of the URL to the builder:

```javascript {data-filename=app/routes/post.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPost } from 'my-app/builders/post';

export default class PostRoute extends Route {
  @service store;

  async model(params) {
    const { content } = await this.store.request(getPost(params.post_id));
    return content.data;
  }
}
```

WarpDrive keeps every ID as a string.
Route params are already strings, so you can pass them as they are.

## Query Params

A route can pass its [query params](../../routing/query-params/) to a builder.
For example, a `posts` route can filter the posts by a tag in the URL of your app:

```javascript {data-filename=app/routes/posts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPostsByTag } from 'my-app/builders/post';

export default class PostsRoute extends Route {
  @service store;

  queryParams = {
    tag: { refreshModel: true },
  };

  async model(params) {
    const { content } = await this.store.request(getPostsByTag(params.tag));
    return content.data;
  }
}
```

With `refreshModel: true`, Ember calls `model` again when the `tag` query param changes.

The query params of your app's URL are different from the query params of the request to your server.
The builder makes the server URL.
Use `buildQueryParams` to add query params to it:

```javascript {data-filename=app/builders/post.js}
import { buildBaseURL, buildQueryParams } from '@warp-drive/utilities';

/** GET /posts?tag=:tag */
export function getPostsByTag(tag) {
  const url = buildBaseURL({ resourcePath: 'posts' });

  return {
    url: `${url}?${buildQueryParams({ tag })}`,
    method: 'GET',
  };
}
```

`buildBaseURL` makes the start of the URL, such as `/posts`.
`buildQueryParams` sorts the params, so the same params always make the same URL.
This matters because the store caches each response by its URL.

## Metadata

The server can send more than records, such as the total number of posts.
A [JSON:API](https://jsonapi.org/format/#document-meta) server puts this in `meta`, and links to other pages of a list in `links`.
The document has both:

```javascript {data-filename=app/routes/posts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPosts } from 'my-app/builders/post';

export default class PostsRoute extends Route {
  @service store;

  async model() {
    const { content } = await this.store.request(getPosts());

    return {
      posts: content.data,
      total: content.meta.total,
    };
  }
}
```

```gjs {data-filename=app/templates/posts.gjs}
<template>
  <h1>Posts ({{@model.total}})</h1>

  <ul>
    {{#each @model.posts as |post|}}
      <li>{{post.title}}</li>
    {{/each}}
  </ul>
</template>
```

The names in `meta` come from your server.
WarpDrive does not change them.

## Cached Responses

The store caches the response of each request.
If you visit a route again, and the cached response is not stale, the store does not ask the server again.
The `model` method resolves at once, and the page shows with no loading substate.

To always ask the server, set `cacheOptions: { reload: true }` in the builder.
To learn when responses become stale, read [Caching](https://warp-drive.io/guides/the-manual/caching/) in the WarpDrive guides.

## Rendering While the Request Loads

A route can also start a request without `await`, and give it to the template.
Then the template can show the page at once, and show a loading state only where the data goes.

Return the request inside an object.
The router waits for a promise that `model` returns directly, but it does not wait for a promise inside an object:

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

The template renders the request with the `<Request>` component:

```gjs {data-filename=app/templates/posts.gjs}
import { Request } from '@warp-drive/ember';

<template>
  <h1>Posts</h1>

  <Request @request={{@model.posts}}>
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

The [Requests in Components](../requests-in-components/) guide shows more about `<Request>`.
