The store is a cache of all the records that your app has loaded.
Usually, records get into the cache as the response to a request.
You can also push records into the cache yourself.

This is useful if you know which records the user will need next.
When the user clicks a link, Ember can render the new page without waiting for the network.

Pushing records is also useful if your app has a streaming connection to the server, such as a WebSocket.
When the server tells you that a record changed, you push the new data.
Every part of the UI that shows the record updates.

### Pushing Records

To push records into the store, call `store.push()` with a JSON:API document.

For example, the blog app has a short, fixed list of tags.
It can put the tags into the store when the app boots.
The application route is the top-most route, and its `model` hook runs once when the app starts.
The `tag` schema is in the [Relationships](../relationships/#toc_many-to-many) guide.

```javascript {data-filename=app/routes/application.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';

export default class ApplicationRoute extends Route {
  @service store;

  model() {
    this.store.push({
      data: [
        {
          id: '1',
          type: 'tag',
          attributes: { name: 'ember' },
          relationships: {
            posts: { links: { related: '/tags/1/posts' } },
          },
        },
        {
          id: '2',
          type: 'tag',
          attributes: { name: 'warp-drive' },
          relationships: {
            posts: { links: { related: '/tags/2/posts' } },
          },
        },
      ],
    });
  }
}
```

`push()` returns the records that it created or updated.
Later, `this.store.peekRecord('tag', '1')` returns the same record without a request.

The document must already be in the shape that the cache expects.
The `type` must match the `type` of a schema.
The attribute names must match the field names, or the `sourceKey` of a field.

`push()` adds new records and updates existing ones.
Fields that are not in the document keep their current values.

### Data in a Different Format

`push()` does not convert data from other formats.
If your server sends a different format, convert it before you push it.
If the data comes from a request, a [handler](../normalizing-responses/) is the best place for that conversion.

### Endpoints That Change Many Records

Sometimes an endpoint runs some business logic and then changes several records.
For example, the blog API can have an endpoint that publishes several drafts at once.
It sets the `publishedAt` field of each post.

You do not need to push the response yourself.
Write a builder for the endpoint and send it with `store.request()`.
If the response is a JSON:API document, the store puts every record in it into the cache:

```javascript {data-filename=app/builders/post.js}
/** POST /api/publish-posts */
export function publishPosts(posts) {
  return {
    url: '/api/publish-posts',
    method: 'POST',
    body: JSON.stringify({ ids: posts.map((post) => post.id) }),
  };
}
```

```javascript {data-filename=app/routes/drafts.js}
import Route from '@ember/routing/route';
import { service } from '@ember/service';
import { publishPosts } from 'my-app/builders/post';

export default class DraftsRoute extends Route {
  @service store;
  @service router;

  publishAll = async (drafts) => {
    await this.store.request(publishPosts(drafts));
    this.router.transitionTo('posts');
  };
}
```

The rest of your app sees the new and changed records right away.

### Real-time Updates

To learn more about pushing updates from a WebSocket or other stream, read
the [real-time guide](https://warp-drive.io/guides/the-manual/realtime/) of WarpDrive.
