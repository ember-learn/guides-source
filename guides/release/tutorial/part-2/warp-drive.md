<!-- Heads up! This is a generated file, do not edit directly. You can find the source at https://github.com/ember-learn/super-rentals-tutorial/blob/master/src/markdown/tutorial/part-2/11-warp-drive.md -->

In this chapter, we will work on removing some code duplication in our route handlers, by switching to use WarpDrive to manage our data. The end result looks exactly the same as before:

<img src="/images/tutorial/part-2/warp-drive/homepage@2x.png" alt="The Super Rentals app by the end of the chapter" width="1024" height="1130">

During this refactor, you will learn about:

- WarpDrive schemas
- Sharing logic with plain functions
- Unit testing plain functions
- Request builders
- Loading records in routes
- The WarpDrive store and RequestManager

## What is WarpDrive?

Now that we've added some features, it's time to do some clean up again!

A while back, we added the `rental` route. If memory serves us well, we didn't do anything too fancy when we added that new route; we just copy-pasted a lot of the same logic from the `index` route.

```js { data-filename="app/routes/index.js" }
import Route from '@ember/routing/route';

const COMMUNITY_CATEGORIES = ['Condo', 'Townhouse', 'Apartment'];

export default class IndexRoute extends Route {
  async model() {
    let response = await fetch('/api/rentals.json');
    let { data } = await response.json();

    return data.map((model) => {
      let { id, attributes } = model;
      let type;

      if (COMMUNITY_CATEGORIES.includes(attributes.category)) {
        type = 'Community';
      } else {
        type = 'Standalone';
      }

      return { id, type, ...attributes };
    });
  }
}
```

```js { data-filename="app/routes/rental.js" }
import Route from '@ember/routing/route';

const COMMUNITY_CATEGORIES = ['Condo', 'Townhouse', 'Apartment'];

export default class RentalRoute extends Route {
  async model(params) {
    let response = await fetch(`/api/rentals/${params.rental_id}.json`);
    let { data } = await response.json();

    let { id, attributes } = data;
    let type;

    if (COMMUNITY_CATEGORIES.includes(attributes.category)) {
      type = 'Community';
    } else {
      type = 'Standalone';
    }

    return { id, type, ...attributes };
  }
}
```

This duplication incurred a bit of _[technical debt](https://en.wikipedia.org/wiki/Technical_debt)_ for us, making our code base harder to maintain in the long run. For example, if we wanted to change something about how our data-fetching logic worked, we'd have to change it in _both_ the `index` and `rental` routes. If we changed things in one place, but forgot about the other spot, we could end up with really subtle bugs in our app! Yikes!

Chances are, as we keep working on this app, we will need to add more routes that fetch data from the server. Since all of our server's API endpoints follow the [JSON:API](https://jsonapi.org/) format, we'd have to keep copying this boilerplate for every single new route we add to the app!

Fortunately, we're not going to do any of that. As it turns out, there's a much better solution here: we can use WarpDrive! [WarpDrive](https://warp-drive.io/guides/) is a library that helps manage data and _application state_ in Ember applications.

<div class="cta">
  <div class="cta-note">
    <div class="cta-note-body">
      <div class="cta-note-heading">Zoey says...</div>
      <div class="cta-note-message">
        <p>WarpDrive used to be called EmberData, and you will still see that name in older guides and addons. WarpDrive also works with other frameworks, not only Ember. You can read more about it in the <a href="https://warp-drive.io">WarpDrive Docs</a></p>
      </div>
    </div>
    <img src="/images/mascots/zoey.png" role="presentation" alt="">
  </div>
</div>

There's a lot to learn about WarpDrive, but let's start by uncovering features that help with our immediate problem.

## WarpDrive Schemas

WarpDrive is built around the idea of organizing your app's data into _records_. Each record has a _type_, and a _[schema](https://warp-drive.io/guides/the-manual/schemas/)_ that describes the fields of that type. Records represent units of information that our application presents to the user. For example, the rental property data we have been working with would be a good candidate.

Enough talking, why don't we give that a try!

```js { data-filename="app/schemas/rental.js" }
import { withDefaults } from '@warp-drive/core/reactive';

export const RentalSchema = withDefaults({
  type: 'rental',
  fields: [
    { kind: 'field', name: 'title' },
    { kind: 'field', name: 'owner' },
    { kind: 'field', name: 'city' },
    { kind: 'field', name: 'location' },
    { kind: 'field', name: 'category' },
    { kind: 'field', name: 'image' },
    { kind: 'field', name: 'bedrooms' },
    { kind: 'field', name: 'description' },
  ],
});
```

Here, we created a `RentalSchema` for the `rental` type. A schema is plain data: it lists the fields, but it does not contain any code. The `withDefaults` function adds the settings that most schemas need, such as the `id` field. When fetching the listing data from the server, each individual rental property will be represented by a _[record](https://warp-drive.io/guides/the-manual/misc/terminology#resource)_ that follows this schema.

We used `field` entries to declare the attributes of a rental property. These attributes correspond directly to the `attributes` data we expect the server to provide in its responses:

```json { data-filename="public/api/rentals/grand-old-mansion.json" }
{
  "data": {
    "type": "rental",
    "id": "grand-old-mansion",
    "attributes": {
      "title": "Grand Old Mansion",
      "owner": "Veruca Salt",
      "city": "San Francisco",
      "location": {
        "lat": 37.7749,
        "lng": -122.4194
      },
      "category": "Estate",
      "bedrooms": 15,
      "image": "https://upload.wikimedia.org/wikipedia/commons/c/cb/Crane_estate_(5).jpg",
      "description": "This grand old mansion sits on over 100 acres of rolling hills and dense redwood forests."
    }
  }
}
```

We can access these attributes on a rental record using standard dot notation, such as `rental.title` or `rental.location.lat`. In addition to the fields we declared here, there will always be an _id_ field as well, which is used to uniquely identify the record and can be accessed using `rental.id`.

<div class="cta">
  <div class="cta-note">
    <div class="cta-note-body">
      <div class="cta-note-heading">Zoey says...</div>
      <div class="cta-note-message">
        <p>The <code>location</code> field holds an object. A <code>field</code> gives us the whole object, but WarpDrive does not track changes to the values inside it. Our app never changes a location, so this is fine for us. If your app needs nested values that update, use a <a href="https://warp-drive.io/guides/the-manual/schemas/complex-fields#schema-objects"><code>schema-object</code> field</a> instead.</p>
      </div>
    </div>
    <img src="/images/mascots/zoey.png" role="presentation" alt="">
  </div>
</div>

## The Store Service

WarpDrive provides a `store` _[service](../../../services/)_. The store needs to know about our schema before it can create rental records. The default blueprint generated an `app/services/store.js` file for us. Let's replace its contents:

```js { data-filename="app/services/store.js" }
import { useRecommendedStore } from '@warp-drive/core';
import { JSONAPICache } from '@warp-drive/json-api';
import { RentalSchema } from 'super-rentals/schemas/rental';

const Store = useRecommendedStore({
  cache: JSONAPICache,
  schemas: [RentalSchema],
});

export default Store;
```

The `useRecommendedStore` function creates a store class with the recommended defaults. The `cache` option tells the store how to cache the responses from our server, which use the [JSON:API](https://jsonapi.org/) format. The `schemas` option registers our rental schema.

## Sharing the Rental Category Type Logic

Our routes also put each rental into one of two groups, Community or Standalone, based on its `category`. The server does not send this value, so it does not belong in our schema. Instead, let's move that logic into a plain function that any part of our app can import:

```js { data-filename="app/utils/rental-category-type.js" }
const COMMUNITY_CATEGORIES = ['Condo', 'Townhouse', 'Apartment'];

export function rentalCategoryType(rental) {
  if (COMMUNITY_CATEGORIES.includes(rental.category)) {
    return 'Community';
  } else {
    return 'Standalone';
  }
}
```

Our components can call this function in their templates. In Ember, a plain function works as a _[helper](../../../components/helper-functions/)_, so `{{rentalCategoryType @rental}}` calls `rentalCategoryType` with the rental and renders the result. Let's use it in both of our rental components:

```gjs { data-filename="app/components/rental.gjs" data-diff="+4,-22,+23" }
import RentalImage from 'super-rentals/components/rental/image';
import Map from 'super-rentals/components/map';
import { LinkTo } from '@ember/routing';
import { rentalCategoryType } from 'super-rentals/utils/rental-category-type';

<template>
  <article class="rental">
    <RentalImage
      src={{@rental.image}}
      alt="A picture of {{@rental.title}}"
    />
    <div class="details">
      <h3>
        <LinkTo @route="rental" @model={{@rental}}>
          {{@rental.title}}
        </LinkTo>
      </h3>
      <div class="detail owner">
        <span>Owner:</span> {{@rental.owner}}
      </div>
      <div class="detail type">
        <span>Type:</span> {{@rental.type}}
        <span>Type:</span> {{rentalCategoryType @rental}}
      </div>
      <div class="detail location">
        <span>Location:</span> {{@rental.city}}
      </div>
      <div class="detail bedrooms">
        <span>Number of bedrooms:</span> {{@rental.bedrooms}}
      </div>
    </div>
    <Map
      @lat={{@rental.location.lat}}
      @lng={{@rental.location.lng}}
      @zoom="9"
      @width="150"
      @height="150"
      role="img"
      aria-label="A map of {{@rental.title}}"
    />
  </article>
</template>
```

```gjs { data-filename="app/components/rental/detailed.gjs" data-diff="+5,-33,+34" }
import Jumbo from 'super-rentals/components/jumbo';
import RentalImage from 'super-rentals/components/rental/image';
import Map from 'super-rentals/components/map';
import ShareButton from 'super-rentals/components/share-button';
import { rentalCategoryType } from 'super-rentals/utils/rental-category-type';

<template>
  <Jumbo>
    <h2>{{@rental.title}}</h2>
    <p>Nice find! This looks like a nice place to stay near {{@rental.city}}.</p>
    <ShareButton
      @text="Check out {{@rental.title}} on Super Rentals!"
      @hashtags="vacation,travel,authentic,blessed,superrentals"
      @via="emberjs"
    >
      Share on Twitter
    </ShareButton>
  </Jumbo>

  <article class="rental detailed">
    <RentalImage
      src={{@rental.image}}
      alt="A picture of {{@rental.title}}"
    />

    <div class="details">
      <h3>About {{@rental.title}}</h3>

      <div class="detail owner">
        <span>Owner:</span> {{@rental.owner}}
      </div>
      <div class="detail type">
        <span>Type:</span> {{@rental.type}} – {{@rental.category}}
        <span>Type:</span> {{rentalCategoryType @rental}} – {{@rental.category}}
      </div>
      <div class="detail location">
        <span>Location:</span> {{@rental.city}}
      </div>
      <div class="detail bedrooms">
        <span>Number of bedrooms:</span> {{@rental.bedrooms}}
      </div>
      <div class="detail description">
        <p>{{@rental.description}}</p>
      </div>
    </div>

    <Map
      @lat={{@rental.location.lat}}
      @lng={{@rental.location.lng}}
      @zoom="12"
      @width="894"
      @height="600"
      alt="A map of {{@rental.title}}"
      class="large"
    />
  </article>
</template>
```

The components now compute this value themselves, so the rental data in our component tests does not need a `type` anymore:

```gjs { data-filename="tests/integration/components/rental-test.gjs" data-diff="-22" }
import { module, test } from 'qunit';
import { setupRenderingTest } from 'super-rentals/tests/helpers';
import { render } from '@ember/test-helpers';
import Rental from 'super-rentals/components/rental';
import { tracked } from '@glimmer/tracking';

module('Integration | Component | rental', function (hooks) {
  setupRenderingTest(hooks);

  test('it renders information about a rental property', async function (assert) {
    class State { 
      @tracked rental = {
        id: 'grand-old-mansion',
        title: 'Grand Old Mansion',
        owner: 'Veruca Salt',
        city: 'San Francisco',
        location: {
          lat: 37.7749,
          lng: -122.4194,
        },
        category: 'Estate',
        type: 'Standalone',
        bedrooms: 15,
        image:
          'https://upload.wikimedia.org/wikipedia/commons/c/cb/Crane_estate_(5).jpg',
        description:
          'This grand old mansion sits on over 100 acres of rolling hills and dense redwood forests.',
      };
    };

    const state = new State();

    await render(<template><Rental @rental={{state.rental}} /></template>);

    assert.dom('article').hasClass('rental');
    assert.dom('article h3').hasText('Grand Old Mansion');
    assert
      .dom('article h3 a')
      .hasAttribute('href', '/rentals/grand-old-mansion');
    assert.dom('article .detail.owner').includesText('Veruca Salt');
    assert.dom('article .detail.type').includesText('Standalone');
    assert.dom('article .detail.location').includesText('San Francisco');
    assert.dom('article .detail.bedrooms').includesText('15');
    assert.dom('article .image').exists();
    assert.dom('article .map').exists();
  });
});
```

```gjs { data-filename="tests/integration/components/rental/detailed-test.gjs" data-diff="-27" }
import { module, test } from 'qunit';
import { setupRenderingTest } from 'super-rentals/tests/helpers';
import { render } from '@ember/test-helpers';
import { tracked } from '@glimmer/tracking';
import RentalDetailed from 'super-rentals/components/rental/detailed';

class State {
  @tracked rental = {};
}

const state = new State();

module('Integration | Component | rental/detailed', function (hooks) {
  setupRenderingTest(hooks);

  hooks.beforeEach(function () {
    state.rental = {
      id: 'grand-old-mansion',
      title: 'Grand Old Mansion',
      owner: 'Veruca Salt',
      city: 'San Francisco',
      location: {
        lat: 37.7749,
        lng: -122.4194,
      },
      category: 'Estate',
      type: 'Standalone',
      bedrooms: 15,
      image:
        'https://upload.wikimedia.org/wikipedia/commons/c/cb/Crane_estate_(5).jpg',
      description:
        'This grand old mansion sits on over 100 acres of rolling hills and dense redwood forests.',
    };
  });

  test('it renders a header with a share button', async function (assert) {
    await render(<template>
      <RentalDetailed @rental={{state.rental}} />
    </template>);

    assert.dom('.jumbo').exists();
    assert.dom('.jumbo h2').containsText('Grand Old Mansion');
    assert
      .dom('.jumbo p')
      .containsText('a nice place to stay near San Francisco');
    assert.dom('.jumbo a.button').containsText('Share on Twitter');
  });

  test('it renders detailed information about a rental property', async function (assert) {
    await render(<template>
      <RentalDetailed @rental={{state.rental}} />
    </template>);

    assert.dom('article').hasClass('rental');
    assert.dom('article h3').containsText('About Grand Old Mansion');
    assert.dom('article .detail.owner').containsText('Veruca Salt');
    assert.dom('article .detail.type').containsText('Standalone – Estate');
    assert.dom('article .detail.location').containsText('San Francisco');
    assert.dom('article .detail.bedrooms').containsText('15');
    assert.dom('article .image').exists();
    assert.dom('article .map').exists();
  });
});
```

## Unit Testing Plain Functions

So far, we haven't had a good place to write tests for this logic. Now that it lives in its own function, it is easy to test this behavior. Let's create a test file for it:

```js { data-filename="tests/unit/utils/rental-category-type-test.js" }
import { rentalCategoryType } from 'super-rentals/utils/rental-category-type';
import { module, test } from 'qunit';

module('Unit | Utility | rental-category-type', function () {
  test('it groups rentals by their category', function (assert) {
    assert.strictEqual(
      rentalCategoryType({ category: 'Estate' }),
      'Standalone',
    );
    assert.strictEqual(rentalCategoryType({ category: 'Condo' }), 'Community');
    assert.strictEqual(
      rentalCategoryType({ category: 'Townhouse' }),
      'Community',
    );
    assert.strictEqual(
      rentalCategoryType({ category: 'Apartment' }),
      'Community',
    );
  });
});
```

This test is also known as a _[unit test](../../../testing/unit-testing-basics/)_. Unlike any of the other tests that we've written thus far, this test doesn't actually _render_ anything. It calls our function with a few rentals and checks the result. Because `rentalCategoryType` is a plain function, the test does not need the store, or even a running app. Any object with a `category` works.

Running the tests in the browser confirms that everything is working as intended:

<img src="/images/tutorial/part-2/warp-drive/pass-1@2x.png" alt="All the tests pass!" width="1024" height="1024">

## Request Builders

Next, let's load our rentals with the store. To do that, we need to describe each request: its URL, and anything else that the server needs. In WarpDrive, a _[builder](https://canary.warp-drive.io/guides/the-manual/requests/builders)_ is a plain function that returns this description, a _request object_. A builder does not send anything. Let's write one builder for each request that our app makes:

```js { data-filename="app/builders/rentals.js" }
/**
 * Gets all rental properties.
 *
 * - Endpoint: `GET /api/rentals.json`
 */
export function getAllRentals() {
  return { url: '/api/rentals.json' };
}

/**
 * Gets one rental property.
 *
 * - Endpoint: `GET /api/rentals/:id.json`
 *
 * @param {string} id the id of the rental property
 */
export function getRental(id) {
  return { url: `/api/rentals/${id}.json` };
}
```

Each builder has a name that says what it does, and a comment that describes its endpoint. Together, the builders in `app/builders` are the one place that says how our app talks to its server. If an endpoint changes, we change its builder, and every part of the app that uses it gets the change.

<div class="cta">
  <div class="cta-note">
    <div class="cta-note-body">
      <div class="cta-note-heading">Zoey says...</div>
      <div class="cta-note-message">
        <p>WarpDrive also has general builders, such as <code>findRecord</code> and <code>query</code> from <code>@warp-drive/utilities/json-api</code>. You can use them inside your own builders, but give every request in your app its own named builder.</p>
      </div>
    </div>
    <img src="/images/mascots/zoey.png" role="presentation" alt="">
  </div>
</div>

## Loading Records in Routes

Alright, now that we have our schema and our builders, it's time to refactor our route handlers to use WarpDrive and remove the duplication!

```js { data-filename="app/routes/index.js" data-diff="-2,-3,+4,+5,-8,-9,-10,-11,-12,-13,-14,+15,-17,-18,-19,-20,-21,-22,-23,-24,+25,+26,+27" }
import Route from '@ember/routing/route';

const COMMUNITY_CATEGORIES = ['Condo', 'Townhouse', 'Apartment'];
import { service } from '@ember/service';
import { getAllRentals } from 'super-rentals/builders/rentals';

export default class IndexRoute extends Route {
  async model() {
    let response = await fetch('/api/rentals.json');
    let { data } = await response.json();

    return data.map((model) => {
      let { id, attributes } = model;
      let type;
  @service store;

      if (COMMUNITY_CATEGORIES.includes(attributes.category)) {
        type = 'Community';
      } else {
        type = 'Standalone';
      }

      return { id, type, ...attributes };
    });
  async model() {
    const { content } = await this.store.request(getAllRentals());
    return content.data;
  }
}
```

```js { data-filename="app/routes/rental.js" data-diff="-2,-3,+4,+5,-8,-9,-10,-11,-12,-13,+14,-16,-17,-18,-19,-20,-21,-22,+23,+24,+25" }
import Route from '@ember/routing/route';

const COMMUNITY_CATEGORIES = ['Condo', 'Townhouse', 'Apartment'];
import { service } from '@ember/service';
import { getRental } from 'super-rentals/builders/rentals';

export default class RentalRoute extends Route {
  async model(params) {
    let response = await fetch(`/api/rentals/${params.rental_id}.json`);
    let { data } = await response.json();

    let { id, attributes } = data;
    let type;
  @service store;

    if (COMMUNITY_CATEGORIES.includes(attributes.category)) {
      type = 'Community';
    } else {
      type = 'Standalone';
    }

    return { id, type, ...attributes };
  async model(params) {
    const { content } = await this.store.request(getRental(params.rental_id));
    return content.data;
  }
}
```

Wow... that removed a lot of code! This is all possible thanks to the power of conventions!

## The WarpDrive Store

As mentioned above, WarpDrive provides a `store` service, which we can inject into our route using the `@service store;` declaration, making the WarpDrive store available as `this.store`. It provides the `request` method for making fetch requests using `RequestManager`. As its name implies: the `RequestManager` is request-centric. Instead of answering questions about specific records or types of records, we ask it about the status of a specific request. To start a request, we call `store.request` with the request object from one of our builders. The server responds with a JSON:API document, and `content.data` holds the rental records that the store made from it, using our schema.

WarpDrive can do many things, and in the default setup it provides caching. WarpDrive's store caches server responses, allowing instant access to previously fetched data. If the data is already cached, you don't need to wait for the server to respond again. If not, the store fetches it for you.

That's a lot of theory, but is this going to work in our app? Let's run the tests and find out!

<img src="/images/tutorial/part-2/warp-drive/pass-2@2x.png" alt="Once again, all the tests are passing!" width="1024" height="1024">

All the tests pass! The UI works exactly the same as before as well, just with much less code!

<img src="/images/tutorial/part-2/warp-drive/homepage@2x.png" alt="The homepage works exactly the same as before, but with much less code!" width="1024" height="1130">

<img src="/images/tutorial/part-2/warp-drive/detailed@2x.png" alt="The details page works exactly the same as before, but with much less code!" width="1024" height="1382">

WarpDrive offers many features (like managing the _relationships_ between different types of records) and there's a lot more we can learn about it. For example, _handlers_ let you change every request in one place, such as adding an authentication header. We are just scratching the surface here. If you want to learn more about WarpDrive, check out the [WarpDrive guides](https://warp-drive.io/guides/)!
