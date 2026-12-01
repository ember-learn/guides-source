A route's JavaScript file is one of the best places in an app to make requests to an API.
In this section of the guides, you'll learn how to use the
[`model`](https://api.emberjs.com/ember/release/classes/Route/methods/model?anchor=model)
method to fetch data by making a HTTP request, and render it in a route's `hbs` template, or pass it down to a component.

For example, take this router:

```javascript {data-filename=app/router.js}
Router.map(function() {
  this.route('favorite-posts');
});
```

In Ember, functions that automatically run during rendering or setup are commonly referred to as "hooks".
When a user first visits the `/favorite-posts` route, the `model` hook in `app/routes/favorite-posts.js` will automatically run.
Here's an example of a model hook in use within a route:

```javascript {data-filename=app/routes/favorite-posts.js}
import Route from '@ember/routing/route';

export default class FavoritePostsRoute extends Route {
  model() {
    console.log('The model hook just ran!');
    return 'Hello Ember!';
  }
}
```

`model` hooks have some special powers:

1. When you return data from this model, it becomes automatically available in the route's `.hbs` file as `@model` and in the route's controller as `this.model`.
2. A `model` hook can return just about any type of data, like a string, object, or array, but the most common pattern is to return a JavaScript [Promise](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Using_promises).
3. If you return a Promise from the model hook, your route will wait for the Promise to resolve before it renders the template.
4. Since the `model` hook is Promise-aware, it is great for making API requests (using tools like [fetch](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)) and returning the results.
5. When using the `model` hook to load data, you can take advantage of other niceties that Ember provides, like [automatic route transitions](../preventing-and-retrying-transitions/) after the data is returned, [loading screens, error handling](../loading-and-error-substates/), and more.
6. The `model` hook may automatically re-run in certain conditions, as you'll read about below.

## Using the `model` hook

To start, here's an example of returning a simple array from the `model` hook. Even if we eventually plan to fetch this data over a network, starting with something simple makes initial development of a new route quick and easy.

```javascript {data-filename=app/routes/favorite-posts.js}
import Route from '@ember/routing/route';

export default class FavoritePostsRoute extends Route {
  model() {
    return [
      { title: 'Ember Roadmap' },
      { title: 'Accessibility in Ember' },
      { title: 'EmberConf Recap' }
    ];
  }
}
```

Now that data can be used in the `favorite-posts` template:

```gjs {data-filename=app/templates/favorite-posts.gjs}
<template>
  {{#each @model as |post|}}
    <div>
      {{post.title}}
    </div>
  {{/each}}
</template>
```

Behind the scenes, what is happening is that the [route's controller](https://api.emberjs.com/ember/release/classes/Route/methods/setupController?anchor=setupController) receives the results of the model hook, and Ember makes the model hook results available to the template. Your app may not have a controller file for the route, but the behavior is the same regardless.

Let's compare some examples using the model hook to make asynchronous HTTP requests to a server somewhere.

### Fetch example

First, here's an example using a core browser API called [`fetch`](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API), which returns a Promise.

```javascript {data-filename=app/routes/photos.js}
import Route from '@ember/routing/route';

export default class PhotosRoute extends Route {
  async model() {
    const response = await fetch('/my-cool-end-point.json');
    const photos = await response.json();

    return { photos };
  }
}
```

### WarpDrive example

[WarpDrive](https://warp-drive.io/guides/) is the data library that is included by default in new Ember apps.
In the next example, the route asks the WarpDrive `store` service to make a request.
A _request builder_ function describes the request.
The request resolves with a response document, and its `content.data` holds the records.

```javascript {data-filename=app/routes/favorite-posts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getFavoritePosts } from 'my-app/builders/posts';

export default class FavoritePostsRoute extends Route {
  @service store;

  async model() {
    const { content } = await this.store.request(getFavoritePosts());

    return content.data;
  }
}
```

<details>
<summary>Setup files for this example</summary>

These files make the example work. They assume that your API returns [JSON:API](https://jsonapi.org/) documents. To learn more, see [WarpDrive schemas](https://warp-drive.io/guides/the-manual/schemas/) and [request builders](https://canary.warp-drive.io/guides/the-manual/requests/builders).

```javascript {data-filename=app/builders/posts.js}
/**
 * Gets the posts that the user marked as favorites.
 */
export function getFavoritePosts() {
  return { url: '/api/posts?filter[favorite]=true' };
}
```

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

</details>

## Multiple Models

What should you do if you need the `model` to return the results of multiple API requests?

Multiple models can be returned through an
[RSVP.hash](https://api.emberjs.com/ember/release/classes/rsvp/methods/hash?anchor=hash).
The `RSVP.hash` method takes an object containing multiple promises.
If all of the promises resolve, the returned promise will resolve to an object that contains the results of each request. For example:

```javascript {data-filename=app/routes/songs.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import RSVP from 'rsvp';
import { getAllSongs } from 'my-app/builders/songs';
import { getAllAlbums } from 'my-app/builders/albums';

export default class SongsRoute extends Route {
  @service store;

  model() {
    return RSVP.hash({
      songs: this.store.request(getAllSongs()).then(({ content }) => content.data),
      albums: this.store.request(getAllAlbums()).then(({ content }) => content.data),
    });
  }
}
```

<details>
<summary>Setup files for this example</summary>

Add each new schema to the `schemas` list in `app/services/store.js`, as in the [WarpDrive example](#toc_warpdrive-example).

```javascript {data-filename=app/builders/songs.js}
/**
 * Gets all songs.
 */
export function getAllSongs() {
  return { url: '/api/songs' };
}
```

```javascript {data-filename=app/builders/albums.js}
/**
 * Gets all albums.
 */
export function getAllAlbums() {
  return { url: '/api/albums' };
}

/**
 * Gets one album.
 */
export function getAlbum(id) {
  return { url: `/api/albums/${id}` };
}
```

```javascript {data-filename=app/schemas/song.js}
import { withDefaults } from '@warp-drive/core/reactive';

export const SongSchema = withDefaults({
  type: 'song',
  fields: [
    { kind: 'field', name: 'name' },
    { kind: 'field', name: 'artist' },
  ],
});
```

```javascript {data-filename=app/schemas/album.js}
import { withDefaults } from '@warp-drive/core/reactive';

export const AlbumSchema = withDefaults({
  type: 'album',
  fields: [
    { kind: 'field', name: 'title' },
    { kind: 'field', name: 'artist' },
  ],
});
```

</details>

<details>
<summary>Using fetch instead</summary>

```javascript {data-filename=app/routes/songs.js}
import Route from '@ember/routing/route';
import RSVP from 'rsvp';

export default class SongsRoute extends Route {
  model() {
    return RSVP.hash({
      songs: fetch('/api/songs').then((response) => response.json()),
      albums: fetch('/api/albums').then((response) => response.json()),
    });
  }
}
```

</details>

In the `songs` template, we can specify both models and use the `{{#each}}` helper to display
each record in the song model and album model:

```gjs {data-filename=app/templates/songs.gjs}
<template>
  <h1>Playlist</h1>

  <ul>
    {{#each @model.songs as |song|}}
      <li>{{song.name}} by {{song.artist}}</li>
    {{/each}}
  </ul>

  <h1>Albums</h1>

  <ul>
    {{#each @model.albums as |album|}}
      <li>{{album.title}} by {{album.artist}}</li>
    {{/each}}
  </ul>
</template>
```

## Dynamic Models

In the examples above, we showed a route that will always return the same data, a collection of favorite posts. Even when the user leaves and re-enters the `/posts` route, they will see the same thing.
But what if you need to request different data after user interaction?
What if a specific post should load based on the URL that the user visited, like `posts/42`?
In Ember, this can be accomplished by defining routes with [dynamic
segments](../defining-your-routes/#toc_dynamic-segments), or by using [query parameters](../query-params/), and then using the dynamic data to make requests.

In the previous Guides topic, we showed making a dynamic segment in the app's `router.js`:

```javascript {data-filename=app/router.js}
Router.map(function() {
  this.route('posts');
  this.route('post', { path: '/post/:post_id' });
});
```

Whatever shows up in the URL at the `:post_id`, the dynamic segment, will be available in the params for the route's `model` hook:

```javascript {data-filename=app/routes/post.js}
import Route from '@ember/routing/route';

export default class PostRoute extends Route {
  model(params) {
    console.log('This is the dynamic segment data: ' + params.post_id);
    // make an API request that uses the id
  }
}
```

In the `model` hook for routes with dynamic segments, it's your job to
turn the ID (something like `47` or `post-slug`) into a model that can
be rendered by the route's template.

In the above example, we could pass the post's ID (`params.post_id`) to
a request builder.

```javascript {data-filename=app/routes/post.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getPost } from 'my-app/builders/posts';

export default class PostRoute extends Route {
  @service store;

  async model(params) {
    const { content } = await this.store.request(getPost(params.post_id));

    return content.data;
  }
}
```

<details>
<summary>Setup files for this example</summary>

Add this builder to the `app/builders/posts.js` file from the [WarpDrive example](#toc_warpdrive-example).

```javascript {data-filename=app/builders/posts.js}
/**
 * Gets one post.
 */
export function getPost(id) {
  return { url: `/api/posts/${id}` };
}
```

</details>

<details>
<summary>Using fetch instead</summary>

```javascript {data-filename=app/routes/post.js}
import Route from '@ember/routing/route';

export default class PostRoute extends Route {
  async model(params) {
    const response = await fetch(`/api/posts/${params.post_id}`);

    return response.json();
  }
}
```

</details>

### Linking to a dynamic segment

There are two ways to link to a dynamic segment from an `.gjs` template using [`<LinkTo>`](../../templates/links/).
Depending on which approach you use, it will affect whether that route's `model` hook is run.
To learn how to link to a dynamic segment from within the JavaScript file, see the API documentation on
[`transitionTo`](https://api.emberjs.com/ember/release/classes/RouterService/methods/transitionTo?anchor=transitionTo)
instead.

When you provide a string or number to the `<LinkTo>`, the dynamic segment's `model` hook will run when the app transitions to the new route.
In this example, `photo.id` might have an id of `4`:

```gjs {data-filename=app/templates/photos.gjs}
import { LinkTo } from '@ember/routing';

<template>
  {{#each @model as |photo|}}
    <LinkTo @route="photo" @model={{photo.id}}>
      link text to display
    </LinkTo>
  {{/each}}
</template>
```

However, if you provide the entire model context, the model hook for that URL segment will _not_ be run.
For this reason, many Ember developers choose to pass only ids to `<LinkTo>` so that the behavior is consistent.

Here's what it looks like to pass the entire `photo` record:

```gjs {data-filename=app/templates/photos.gjs}
import { LinkTo } from '@ember/routing';

<template>
  {{#each @model as |photo|}}
    <LinkTo @route="photo" @model={{photo}}>
      link text to display
    </LinkTo>
  {{/each}}
</template>
```

If you decide to pass the entire model, be sure to cover this behavior in your [application tests](../../testing/testing-application/).

If a route you are trying to link to has multiple dynamic segments, like `/photos/4/comments/18`, be sure to specify all the necessary information for each segment:

```gjs
import { LinkTo } from '@ember/routing';

<template>
  <LinkTo @route="photos.photo.comments.comment" @models={{array 4 18}}>
    link text to display
  </LinkTo>
</template>
```

Routes without dynamic segments will always execute the model hook.

## Reusing Route Context

Sometimes you need to fetch a model, but your route doesn't have the parameters, because it's
a child route and the route directly above or a few levels above has the parameters that your route
needs.
You might run into this if you have a URL like `/album/4/songs/18`, and when you're in the songs route, you need an album ID.

In this scenario, you can use the `paramsFor` method to get the parameters of a parent route.

```javascript {data-filename=app/routes/album/index.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { getAlbumSongs } from 'my-app/builders/songs';

export default class AlbumIndexRoute extends Route {
  @service store;

  async model() {
    let { album_id } = this.paramsFor('album');
    const { content } = await this.store.request(getAlbumSongs(album_id));

    return content.data;
  }
}
```

<details>
<summary>Setup files for this example</summary>

Add this builder to the `app/builders/songs.js` file from the [Multiple Models](#toc_multiple-models) example.

```javascript {data-filename=app/builders/songs.js}
/**
 * Gets the songs of one album.
 */
export function getAlbumSongs(albumId) {
  return { url: `/api/albums/${albumId}/songs` };
}
```

</details>

<details>
<summary>Using fetch instead</summary>

```javascript {data-filename=app/routes/album/index.js}
import Route from '@ember/routing/route';

export default class AlbumIndexRoute extends Route {
  async model() {
    let { album_id } = this.paramsFor('album');
    const response = await fetch(`/api/albums/${album_id}/songs`);

    return response.json();
  }
}
```

</details>

This is guaranteed to work because the parent route is loaded. But if you tried to
do `paramsFor` on a sibling route, you wouldn't have the results you expected.

This is a great way to use the parent context to load something that you want.
Using `paramsFor` will also give you the query params defined on that route's controller.
This method could also be used to look up the current route's parameters from an action
or another method on the route, and in that case we have a shortcut: `this.paramsFor(this.routeName)`.

In our case, the parent route had already loaded its songs, so we would be writing unnecessary fetching logic.
Let's rewrite the same route, but use `modelFor`, which works the same way, but returns the model
from the parent route.

```javascript {data-filename=app/routes/album/index.js}
import Route from '@ember/routing/route';

export default class AlbumIndexRoute extends Route {
  model() {
    let { songs } = this.modelFor('album');

    return songs;
  }
}
```

In the case above, the parent route looked something like this:

```javascript {data-filename=app/routes/album.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import RSVP from 'rsvp';
import { getAlbum } from 'my-app/builders/albums';
import { getAlbumSongs } from 'my-app/builders/songs';

export default class AlbumRoute extends Route {
  @service store;

  model({ album_id }) {
    return RSVP.hash({
      album: this.store.request(getAlbum(album_id)).then(({ content }) => content.data),
      songs: this.store.request(getAlbumSongs(album_id)).then(({ content }) => content.data),
    });
  }
}
```

<details>
<summary>Using fetch instead</summary>

```javascript {data-filename=app/routes/album.js}
import Route from '@ember/routing/route';
import RSVP from 'rsvp';

export default class AlbumRoute extends Route {
  model({ album_id }) {
    return RSVP.hash({
      album: fetch(`/api/albums/${album_id}`).then((response) => response.json()),
      songs: fetch(`/api/albums/${album_id}/songs`).then((response) => response.json()),
    });
  }
}
```

</details>

And calling `modelFor` returned the result of the `model` hook.

## Debugging models

If you are having trouble getting a model's data to show up in the template, here are some tips:

- Use the [`{{debugger}}`](https://api.emberjs.com/ember/release/classes/Ember.Templates.helpers/methods/debugger?anchor=debugger) or [`{{log}}`](https://api.emberjs.com/ember/release/classes/Ember.Templates.helpers/methods/log?anchor=log) helper to inspect the `{{@model}}` from the template
- return hard-coded sample data as a test to see if the problem is really in the model hook, or elsewhere down the line
- study JavaScript Promises in general, to make sure you are returning data from the Promise correctly
- make sure your `model` hook has a `return` statement
- check to see whether the data returned from a `model` hook is an object, array, or JavaScript Primitive. For example, if the result of `model` is an array, using `{{@model}}` in the template won't work. You will need to iterate over the array with an [`{{#each}}`](https://api.emberjs.com/ember/release/classes/Ember.Templates.helpers/methods/each?anchor=each) helper. If the result is an object, you need to access the individual attribute like `{{@model.title}}` to render it in the template.
- use your browser's development tools to examine the outgoing and incoming API responses and see if they match what your code expects
- If you are using WarpDrive, use the [Ember Inspector](../../ember-inspector/) browser plugin to explore the View Tree/Model and Data sections.
