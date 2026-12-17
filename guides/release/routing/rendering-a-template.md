One job of a route handler is rendering the appropriate template to the screen.

By default, a route handler will render the template with the same name as the
route. Take this router:

```javascript {data-filename=app/router.js}
Router.map(function() {
  this.route('posts', function() {
    this.route('new');
  });
});
```

Here, the `posts` route will render the `posts.gjs` template, and
the `posts.new` route will render `posts/new.gjs`.

Each template will be rendered into the `{{outlet}}` of its parent route's
template. For example, the `posts.new` route will render its template into the
`posts.gjs`'s `{{outlet}}`, and the `posts` route will render its template into
the `application.gjs`'s `{{outlet}}`.

## Rendering a Component in a Route Template

A `.gjs` route template can import and render [components](../../components/introducing-components/).
For example, create a `PostHeading` component that reads its `@title` argument:

```gjs {data-filename="app/components/post-heading.gjs"}
<template>
  <h1>{{@title}}</h1>
</template>
```

Import the component into the `posts.new` route template and pass it a title:

```gjs {data-filename="app/templates/posts/new.gjs"}
import PostHeading from '../../components/post-heading';

<template>
  <PostHeading @title="New Post" />
</template>
```

When a route loads data, you can pass values from [`@model`](../specifying-a-routes-model/) in the same way.
For a longer example, see [Component Basics](../../tutorial/part-1/component-basics/).
