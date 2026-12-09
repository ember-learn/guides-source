A component can make its own requests.
It does not need a route to load the data first.

The examples use builders, such as `getPosts`, from the `app/builders/` folder.
To learn how to write builders, read [Builders](https://canary.warp-drive.io/guides/the-manual/requests/builders) in the WarpDrive guides.

## The `<Request>` Component

The `<Request>` component from `@warp-drive/ember` sends a request and renders a block for each state of it.
Pass the result of a builder as `@query`:

```gjs {data-filename=app/components/post-list.gjs}
import { Request } from '@warp-drive/ember';
import { getPosts } from 'my-app/builders/post';

<template>
  <Request @query={{(getPosts)}}>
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
To pass an argument to the builder, write it after the name, such as `(getPost @postId)`.

The component renders one block at a time:

- `<:loading>` while the request is pending.
- `<:content>` when the request succeeds. The block gets the response document, and `content.data` holds the records.
- `<:error>` when the request fails. If you do not give an `<:error>` block, the component throws the error.

If a route already started the request, pass it as `@request` in place of `@query`, as shown in [Requests in Routes](../requests-in-routes/#toc_rendering-while-the-request-loads).

### Sharing Requests

Each component can ask for the data that it shows.
If two components render the same request, the store sends one network request and gives the same records to both.
You do not need to load data in one place and pass it down.

### Retrying and Refreshing

The `<:error>` block also gets a `retry` function, and the `<:content>` block gets a `refresh` function:

```gjs {data-filename=app/components/post-list.gjs}
import { on } from '@ember/modifier';
import { Request } from '@warp-drive/ember';
import { getPosts } from 'my-app/builders/post';

<template>
  <Request @query={{(getPosts)}}>
    <:content as |content features|>
      <button type="button" {{on "click" features.refresh}}>Refresh</button>
      <ul>
        {{#each content.data as |post|}}
          <li>{{post.title}}</li>
        {{/each}}
      </ul>
    </:content>

    <:error as |error features|>
      <p>{{error.message}}</p>
      <button type="button" {{on "click" features.retry}}>Try again</button>
    </:error>
  </Request>
</template>
```

### Lists After a Change

A list on the screen can show old data after your app creates or deletes a record.
To load the list again when the store marks it as stale, pass `@autorefresh`:

```gjs
<Request
  @query={{(getPosts)}}
  @autorefresh={{true}}
  @autorefreshBehavior="refresh"
>
  ...
</Request>
```

With `@autorefreshBehavior="refresh"`, the current list stays on the screen until the new response arrives.

The store marks a list as stale only if the builder of the list says which types of records it holds.
Set `op` and `cacheOptions.types` in the builder:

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

When your app creates a `post`, the store marks this list as stale, and `<Request>` loads it again.

## Requests in a Component Class

In a component class, use `getRequestState` to read the state of a request.
The state is reactive, so the template updates when the request finishes.
Make the request once, in a class field, so that each render does not make a new request:

```gjs {data-filename=app/components/post-count.gjs}
import Component from '@glimmer/component';
import { service } from '@ember/service';
import { getRequestState } from '@warp-drive/ember';
import { getPosts } from 'my-app/builders/post';

export default class PostCount extends Component {
  @service store;

  request = getRequestState(this.store.request(getPosts()));

  <template>
    {{#if this.request.isLoading}}
      Loading...
    {{else if this.request.isSuccess}}
      {{this.request.value.data.length}} posts
    {{/if}}
  </template>
}
```

Do not keep a `@tracked` property for the loading state.
`getRequestState` already has `isLoading`, `isSuccess`, `isError`, `value`, and `error`.

## Saving Changes

Records from the server are immutable.
To change a record, check out an editable copy with `checkout()`, change the copy, and save it with a request.

This component edits the title of a post.
It gets the editable copy as `@post`, and saves it on submit:

```gjs {data-filename=app/components/edit-post.gjs}
import Component from '@glimmer/component';
import { service } from '@ember/service';
import { on } from '@ember/modifier';
import { updatePost } from 'my-app/builders/post';

export default class EditPost extends Component {
  @service store;
  @service router;

  setTitle = (event) => {
    this.args.post.title = event.target.value;
  };

  save = async (event) => {
    event.preventDefault();

    const post = this.args.post;
    await this.store.request(updatePost(post, { title: post.title }));

    this.router.transitionTo('posts.show', post.id);
  };

  <template>
    <form {{on "submit" this.save}}>
      <label>
        Title
        <input value={{@post.title}} {{on "input" this.setTitle}} />
      </label>
      <button type="submit">Save</button>
    </form>
  </template>
}
```

The route checks out the copy before it gives the post to the component:

```javascript {data-filename=app/routes/posts/edit.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { checkout } from '@warp-drive/core/reactive';
import { getPost } from 'my-app/builders/post';

export default class PostsEditRoute extends Route {
  @service store;

  async model(params) {
    const { content } = await this.store.request(getPost(params.post_id));
    return checkout(content.data);
  }
}
```

The editable copy holds the form state.
Do not copy the fields of the record into `@tracked` properties.

The `updatePost` builder makes a `PATCH` request with the attributes to save:

```javascript {data-filename=app/builders/post.js}
import { recordIdentifierFor } from '@warp-drive/core';
import { buildBaseURL } from '@warp-drive/utilities';

/** PATCH /posts/:id */
export function updatePost(post, attributes) {
  return {
    url: buildBaseURL({
      op: 'updateRecord',
      identifier: { type: 'post', id: post.id },
      resourcePath: 'posts',
    }),
    method: 'PATCH',
    body: JSON.stringify({
      data: { type: 'post', id: post.id, attributes },
    }),
    op: 'updateRecord',
    records: [recordIdentifierFor(post)],
  };
}
```

The `op` and `records` properties tell the store which record the request saves.
When the server accepts the change, the store updates the record.
Every template that shows the post then shows the new title.

The [TodoMVC tutorial](https://canary.warp-drive.io/guides/tutorials/todomvc/) of the WarpDrive project shows more examples that create, edit, and delete records in an Ember app.
