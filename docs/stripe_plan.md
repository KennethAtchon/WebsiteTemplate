We are using firebase stripe. Do not use the basic "Stripe" sdk at all, only firebase one. This document will contain everything you need to know about how to use the firebase stripe.

 How this extension works

Use this extension as a backend for your Stripe payments.

The extension supports multiple use cases:

    Process one-time payments with Stripe Checkout on the web.
    Create subscriptions for your users and manage access control via Firebase Authentication.
    Process payments & set up payment methods with the mobile payment sheet on Android, iOS, or with React Native.

Subscription payments with Stripe Checkout

Users can sign-up for your digital goods and paid content with Stripe Checkout and manage their subscriptions with the Stripe customer portal.

This extension syncs customers’ subscription status with your Cloud Firestore and adds custom claims using Firebase Authentication for convenient access control in your application.

The design for Stripe Checkout and the customer portal can be customized in your Stripe Dashboard branding settings. See this example which is customized to match the Firebase color scheme:

Stripe Checkout Page
Stripe Customer Portal
Recommended usage

If you’re building on the web platform, you can use this extension for any of your payment use cases.

If you’re developing native mobile applications and you’re selling digital products or services within your app, (e.g. subscriptions, in-game currencies, game levels, access to premium content, or unlocking a full version), you must use the app store’s in-app purchase APIs. See Apple’s and Google’s guidelines for more information.

For all other scenarios you can use the stripe-android, stripe-ios, stripe-react-native, or flutter_stripe SDKs.
Client SDK

You can use the @invertase/firestore-stripe-payments
JavaScript package to easily access this extension from web clients. This client SDK provides
TypeScript type definitions and high-level convenience APIs for most common operations client
applications would want to implement using the extension.

Use a package manager like NPM to install the above package, and use it in conjunction with
the Firebase Web SDK.
Events

This extension emits events, which allows you to listen to and run custom logic at different trigger points during the functioning of the extension. For example you can listen to events when a product has been added via the product.created event, or whenever a payment has succeeded through the invoice.payment_succeeded event.
Additional setup

Before installing this extension, set up the following Firebase services in your Firebase project:

    Cloud Firestore to store customer & subscription details.
        Follow the steps in the documentation to create a Cloud Firestore database.
    Firebase Authentication to enable different sign-up options for your users.
        Enable the sign-in methods in the Firebase console that you want to offer your users.

Then, in the Stripe Dashboard:

    Create a new restricted key with write access for the “Customers”, “Checkout Sessions” and “Customer portal” resources, and read-only access for the “Subscriptions” and “Prices” resources.

Billing

This extension uses the following Firebase services which may have associated charges:

    Cloud Firestore
    Cloud Functions
    Cloud Secret Manager
    Firebase Authentication
    If you enable events Eventarc fees apply.

This extension also uses the following third-party services:

    Stripe Payments (pricing information)
    Stripe Billing (when using subscriptions. pricing information)

You are responsible for any costs associated with your use of these services.
Note from Firebase

To install this extension, your Firebase project must be on the Blaze (pay-as-you-go) plan. You will only be charged for the resources you use. Most Firebase services offer a free tier for low-volume use. Learn more about Firebase billing.

Starting August 17 2020, you will be billed a small amount (typically less than $0.10) when you install or reconfigure this extension. See the Cloud Functions for Firebase billing FAQ for a detailed explanation.


 What you can configure

Cloud Functions deployment location

    Where do you want to deploy the functions created for this extension? You usually want a location close to your database. For help selecting a location, refer to the location selection guide.
Products and pricing plans collection

    What is the path to the Cloud Firestore collection where the extension should store Stripe pricing plans?
Customer details and subscriptions collection

    What is the path to the Cloud Firestore collection where the extension should store Stripe customer details? This can be the location of an existing user collection, the extension will not overwrite your existing data but rather merge the Stripe data into your existing uid docs.
Stripe configuration collection

    What is the path to the Cloud Firestore collection where the extension should store Stripe configuration?
Sync new users to Stripe customers and Cloud Firestore

    Do you want to automatically sync new users to customer objects in Stripe? If set to ‘Sync’, the extension will create a new customer object in Stripe and add a new doc to the customer collection in Firestore when a new user signs up via Firebase Authentication. If set to ‘Do not sync’ (default), the extension will create the customer object “on the fly” with the first checkout session creation.
Automatically delete Stripe customer objects

    Do you want to automatically delete customer objects in Stripe? When a user is deleted in Firebase Authentication or in Cloud Firestore and set to ‘Auto delete’ the extension will delete their customer object in Stripe which will immediately cancel all subscriptions for the user.
Stripe API key with restricted access

    What is your Stripe API key? We recommend creating a new restricted key with write access only for the “Customers”, “Checkout Sessions” and “Customer portal” resources. And read-only access for the “Subscriptions” and “Prices” resources.
Stripe webhook secret

    This is your signing secret for a Stripe-registered webhook. This webhook can only be registered after installation. Leave this value untouched during installation, then follow the postinstall instructions for registering your webhook and configuring this value.
Minimum instances for createCheckoutSession function

    Set the minimum number of function instances that should be always be available to create Checkout Sessions. This number can be adjusted to reduce cold starts and increase the responsiveness of Checkout Session creation requests. Suggested values are 0 or 1. Please note this setting will likely incur billing costss, see the Firebase documentation for more information.


 Cloud functions

createCustomer
    Creates a Stripe customer object when a new user signs up. 
createCheckoutSession
    Creates a Checkout session to collect the customer's payment details. 
createPortalLink
    Creates links to the customer portal for the user to manage their payment & subscription details. 
handleWebhookEvents
    Handles Stripe webhook events to keep subscription statuses in sync and update custom claims. 
onUserDeleted
    Deletes the Stripe customer object and cancels all their subscriptions when the user is deleted in Firebase Authentication. 
onCustomerDataDeleted
    Deletes the Stripe customer object and cancels all their subscriptions when the customer doc in Cloud Firestore is deleted. 

Cloud Secret Manager secrets

STRIPE_API_KEY
    Stripe API key with restricted access 
STRIPE_WEBHOOK_SECRET
    Stripe webhook secret 

Values for these configuration parameters will be stored in Cloud Secret Manager and managed by Firebase Extensions (Firebase Extensions Service Agent will be granted Secret Admin role on these secrets).
Eventarc Channel

projects/${PROJECT}/locations/${REGION}/channels/firebase
    When events are enabled, an Eventarc Channel is used to publish events and create event triggers. 

     Using the Firebase console

To install and manage extensions, you can use the Firebase console

.
Using the Firebase CLI

To install and manage extensions, you can also use the Firebase CLI:

    Step 1: Run the following npm command to install the CLI or update to the latest CLI version.

    npm install -g firebase-tools

    Doesn't work? Take a look at the Firebase CLI reference or change your npm permissions.
    Step 2: Set up a new Firebase project directory or navigate to an existing one
    Step 3: Add this extension to your extension manifest by running

    firebase ext:install invertase/firestore-stripe-payments --project=projectId_or_alias

    Step 4 (Optional): Test this extension locally with the Emulator Suite

    firebase emulators:start

    Step 5: Deploy the extension instances in your manifest to your project

    firebase deploy --only extensions --project=projectId_or_alias

Using an autogenerated SDK

To install and manage extensions, you can also use an autogenerated SDK:

    Step 1: Run the following npm command to install the CLI or update to the latest CLI version.

    npm install -g firebase-tools

    Doesn't work? Take a look at the Firebase CLI reference or change your npm permissions.
    Step 2: Set up a new Firebase project directory or navigate to an existing one
    Step 3: Generate an SDK for this extension by running

    firebase ext:sdk:install invertase/firestore-stripe-payments --project=projectId_or_alias

    Step 4: Configure one or more extension instances in your functions codebase.
    Step 5: Deploy the extension instances in your codebase to your project

    firebase deploy --only functions --project=projectId_or_alias


Client SDK

You can use the @invertase/firestore-stripe-payments
JavaScript package to easily access this extension from web clients. This client SDK provides
TypeScript type definitions and high-level convenience APIs for most common operations client
applications would want to implement using the extension.

Use a package manager like NPM to install the above package, and use it in conjunction with
the Firebase Web SDK.
Configuring the extension

Before you proceed, make sure you have the following Firebase services set up:

    Cloud Firestore to store customer & subscription details.
        Follow the steps in the documentation to create a Cloud Firestore database.
    Firebase Authentication to enable different sign-up options for your users.
        Enable the sign-in methods in the Firebase console that you want to offer your users.

Set your Cloud Firestore security rules

It is crucial to limit data access to authenticated users only and for users to only be able to see their own information. For product and pricing information it is important to disable write access for client applications. Use the rules below to restrict access as recommended in your project’s Cloud Firestore rules:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /customers/{uid} {
      allow read: if request.auth.uid == uid;

      match /checkout_sessions/{id} {
        allow read, write: if request.auth.uid == uid;
      }
      match /subscriptions/{id} {
        allow read: if request.auth.uid == uid;
      }
      match /payments/{id} {
        allow read: if request.auth.uid == uid;
      }
    }

    match /products/{id} {
      allow read: if true;

      match /prices/{id} {
        allow read: if true;
      }

      match /tax_rates/{id} {
        allow read: if true;
      }
    }
  }
}

Configure Stripe webhooks

You need to set up a webhook that synchronizes relevant details from Stripe with your Cloud Firestore. This includes product and pricing data from the Stripe Dashboard, as well as customer’s subscription details.

Here’s how to set up the webhook and configure your extension to use it:

    Configure your webhook:

        Go to the Stripe dashboard.

        Use the URL of your extension’s function as the endpoint URL. Here’s your function’s URL: https://us-central1-gamma-didiservices.cloudfunctions.net/ext-firestore-stripe-payments-handleWebhookEvents

        Select the following events:
        product.created
        product.updated
        product.deleted
        price.created
        price.updated
        price.deleted
        checkout.session.completed
        customer.subscription.created
        customer.subscription.updated
        customer.subscription.deleted
        payment_intent.processing
        payment_intent.succeeded
        payment_intent.canceled
        payment_intent.payment_failed
        tax_rate.created (optional)
        tax_rate.updated (optional)
        invoice.paid (optional, will sync invoices to Cloud Firestore)
        invoice.payment_succeeded (optional, will sync invoices to Cloud Firestore)
        invoice.payment_failed (optional, will sync invoices to Cloud Firestore)
        invoice.upcoming (optional, will sync invoices to Cloud Firestore)
        invoice.marked_uncollectible (optional, will sync invoices to Cloud Firestore)
        invoice.payment_action_required (optional, will sync invoices to Cloud Firestore)

    Using the Firebase console or Firebase CLI, reconfigure your extension with your webhook’s signing secret (such as, whsec_12345678). Enter the value in the parameter called Stripe webhook secret. Make sure you scroll back to the top of the Extension configuration page and click ‘Save’ otherwise your Stripe webhook secret will not be saved.

Create product and pricing information (only required when building on the web platform)

For Stripe to automatically bill your users for recurring payments, you need to create your product and pricing information in the Stripe Dashboard. When you create or update your product and price information in the Stripe Dashboard these details are automatically synced with your Cloud Firestore, as long as the webhook is configured correctly as described above.

The extension currently supports pricing plans that bill a predefined amount at a specific interval. More complex plans (e.g. different pricing tiers or seats) are not yet supported. If you’d like to see support for these, please open a feature request issue with details about your business model and pricing plans.

For example, this extension works well for business models with different access level tiers, e.g.:

    Product 1: Basic membership
        Price 1: 10 USD per month
        Price 2: 100 USD per year
        Price 3: 8 GBP per month
        Price 4: 80 GBP per year
        […]: additional currency and interval combinations
    Product 2: Premium membership
        Price 1: 20 USD per month
        Price 2: 200 USD per year
        Price 3: 16 GBP per month
        Price 4: 160 GBP per year
        […]: additional currency and interval combinations

Assign custom claim roles to products (only used for subscriptions)

If you want users to get assigned a custom claim role to give them access to certain data when subscribed to a specific product, you can set a firebaseRole metadata value on the Stripe product (see screenshot).

The value you set for firebaseRole (e.g. “premium” in the screenshot above) will be set as a custom claim stripeRole on the user. This allows you to set specific security access rules based on the user’s roles, or limit access to certain pages. For example if you have one basic role and one premium role you could add the following to your Cloud Firestore rules:

rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    function hasBasicSubs() {
      return request.auth.token.stripeRole == "basic";
    }

    function hasPremiumSubs() {
      return request.auth.token.stripeRole == "premium";
    }

    match /content-basic/{doc} {
      allow read: if hasBasicSubs() || hasPremiumSubs();
    }
    match /content-premium/{doc} {
      allow read: if hasPremiumSubs();
    }
  }
}

Alternatively you can validate their role client-side with the JavaScript SDK. When doing so you need to make sure to force-refresh the user token:

import { getAuth } from 'firebase/auth';

async function getCustomClaimRole() {
  const auth = getAuth();
  await auth.currentUser?.getIdToken(true);
  const decodedToken = await auth.currentUser?.getIdTokenResult();
  return decodedToken?.claims.stripeRole;
}

Configure the Stripe customer portal (only used for subscriptions)

    Set your custom branding in the settings.
    Configure the Customer Portal settings.
    Toggle on “Allow customers to update their payment methods”.
    Toggle on “Allow customers to update subscriptions”.
    Toggle on “Allow customers to cancel subscriptions”.
    Add the products and prices that you want to allow customer to switch between.
    Set up the required business information and links.

Using the extension

Once you’ve configured the extension you can add payments and access control to your websites and mobile apps fully client-side with the corresponding Firebase SDKs. You can experience a subscriptions demo application at https://stripe-subs-ext.web.app and find the demo source code on GitHub;
Sign-up users with Firebase Authentication

The quickest way to sign-up new users is by using the FirebaseUI library. Follow the steps outlined in the official docs. When configuring the extension you can choose to ‘Sync’ new users to Stripe. If set to ‘Sync’, the extension listens to new users signing up and then automatically creates a Stripe customer object and a customer record in your Cloud Firestore. If set to ‘Do not sync’ (default), the extension will create the customer object “on the fly” with the first checkout session creation.
List available products and prices

Products and pricing information are normal collections and docs in your Cloud Firestore and can be queried as such:

import { collection, query, where, getDocs } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const productsQuery = query(
  collection(db, "products"),
  where("active", "==", true)
);

const querySnapshot = await getDocs(productsQuery);
querySnapshot.forEach(async (doc) => {
  console.log(doc.id, " => ", doc.data());
  const priceSnap = await getDocs(collection(doc.ref, "prices"));
  priceSnap.forEach((priceDoc) => {
    console.log(priceDoc.id, " => ", priceDoc.data());
  });
});

One-time payments on the web

You can create Checkout Sessions for one-time payments when referencing a one-time price ID. One-time payments will be synced to Cloud Firestore into a payments collection for the relevant customer doc if you update your webhook handler in the Stripe dashboard to include the following events: payment_intent.succeeded, payment_intent.payment_failed, payment_intent.canceled, payment_intent.processing.

To create a Checkout Session ID for a one-time payment, pass mode: 'payment' to the Checkout Session doc creation:

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    mode: "payment",
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl", // One-time price created in Stripe
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Mobile payments (with the mobile payment sheet on iOS and Android)
One-time payments

To create a one time payment in your mobile application, create a new doc in your customers/{uid}/checkout_sessions collection with the following parameters:

    client: ‘mobile’
    mode: ‘payment’
    amount: {payment amount}
    currency: {currency code}

Then listen for the extension to append paymentIntentClientSecret, ephemeralKeySecret, and customer to the doc and use these to integrate the mobile payment sheet.
Set up a payment method for future usage

You can collect a payment method from your customer to charge it at a later point in time. To do so create a new doc in your customers/{uid}/checkout_sessions collection with the following parameters:

    client: ‘mobile’
    mode: ‘setup’

Then listen for the extension to append setupIntentClientSecret, ephemeralKeySecret, and customer to the doc and use these to integrate the mobile payment sheet.
Subscription payments (web only)
Start a subscription with Stripe Checkout

To subscribe the user to a specific pricing plan, create a new doc in the checkout_sessions collection for the user. The extension will update the doc with a Stripe Checkout session ID which you then use to redirect the user to the checkout page.

import { collection, doc, addDoc, onSnapshot } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

// Wait for the CheckoutSession to get attached by the extension
onSnapshot(docRef, (snap) => {
  const { error, url } = snap.data();
  if (error) {
    // Show an error to your customer and
    // inspect your Cloud Function logs in the Firebase console.
    alert(`An error occured: ${error.message}`);
  }
  if (url) {
    // We have a Stripe Checkout URL, let's redirect.
    window.location.assign(url);
  }
});

Handling trials

You can specify subscription trial period when creating the checkout session by using the trial_period_days parameter. Refer to the docs for a detailed guide on free trials and how to set them up.

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    trial_period_days: 7,
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Applying discount, coupon, promotion codes

You can create customer-facing promotion codes in the Stripe Dashboard. Refer to the docs for a detailed guide on how to set these up.

In order for the promotion code redemption box to show up on the checkout page, set allow_promotion_codes: true when creating the checkout_sessions document:

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    allow_promotion_codes: true,
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Applying promotion codes programmatically

You can set a promotion code to be applied to the checkout session without the customer needing to input it.

NOTE: anyone with access to a promotion code ID would be able to apply it to their checkout session. Therefore make sure to limit your promotion codes and archive any codes you don’t want to offer anymore.

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    promotion_code: "promo_1HCrfVHYgolSBA35b1q98MNk",
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Automatic tax calculation with Stripe Tax

Stripe Tax lets you calculate and collect sales tax, VAT, and GST. Know where to register, automatically collect the right amount of tax, and access the reports you need to file returns.

    Request access: https://stripe.com/tax#request-access
    Set up Stripe Tax in the Dashboard: https://stripe.com/docs/tax/set-up
    Enable automatic tax calculation when creating your checkout_sessions docs:

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    automatic_tax: true, // Automatically calculate tax based on the customer's address
    tax_id_collection: true, // Collect the customer's tax ID (important for B2B transactions)
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Applying tax rates dynamically

Stripe Checkout supports applying the correct tax rate for customers in US, GB, AU, and all countries in the EU. With dynamic tax rates, you create tax rates for different regions (e.g., a 20% VAT tax rate for customers in the UK and a 7.25% sales tax rate for customers in California, US) and Stripe attempts to match your customer’s location to one of those tax rates.

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    line_items: [
      {
        price: "price_1HCUD4HYgolSBA35icTHEXd5",
        quantity: 1,
        dynamic_tax_rates: [
          "txr_1IJJtvHYgolSBA35ITTBOaew",
          "txr_1Hlsk0HYgolSBA35rlraUVWO",
          "txr_1HCshzHYgolSBA35WkPjzOOi",
        ],
      },
    ],
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Applying static tax rates

You can collect and report taxes with Tax Rates. To apply tax rates to the subscription, you first need to create your tax rates in the Stripe Dashboard. When creating a new checkout_sessions document, specify the optional tax_rates list with up to five tax rate IDs:

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    tax_rates: ["txr_1HCjzTHYgolSBA35m0e1tJN5"],
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Collecting a shipping address during checkout

To collect a shipping address from your customer during checkout, you need to create a shipping_countries doc in your products collection. This doc needs to have a field called allowed_countries which needs to be an array. In this array, add the country codes for the countries that you ship to. You can find a list of supported countries here.

Secondly, you need to add collect_shipping_address: true to the Checkout Session doc creation:

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    collect_shipping_address: true,
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

Setting metadata on the subscription

You can optionally set a metadata object with key-value pairs when creating the checkout session. This can be useful for storing additional information about the customer’s subscription. This metadata will be synced to both the Stripe subscription object (making it searchable in the Stripe Dashboard) and the subscription document in the Cloud Firestore.

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    price: "price_1GqIC8HYgolSBA35zoTTN2Zl",
    success_url: window.location.origin,
    cancel_url: window.location.origin,
    metadata: {
      item: "item001",
    },
  }
);

Adding multiple prices, including one-time setup fees

In addition to recurring prices, you can add one-time prices. These will only be on the initial invoice. This is useful for adding setup fees or other one-time fees associated with a subscription. To do so you will need to pass a line_items array instead:

import { collection, doc, addDoc } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const docRef = await addDoc(
  collection(
    db,
    "customers",
    currentUser.uid,
    "checkout_sessions"
  ),
  {
    line_items: [
      {
        price: "price_1HCUD4HYgolSBA35icTHEXd5", // RECURRING_PRICE_ID
        quantity: 1,
        tax_rates: ["txr_1HCjzTHYgolSBA35m0e1tJN5"],
      },
      {
        price: "price_1HEtgDHYgolSBA35LMkO3ExX", // ONE_TIME_PRICE_ID
        quantity: 1,
        tax_rates: ["txr_1HCjzTHYgolSBA35m0e1tJN5"],
      },
    ],
    success_url: window.location.origin,
    cancel_url: window.location.origin,
  }
);

NOTE: If you specify more than one recurring price in the line_items array, the subscription object in Cloud Firestore will list all recurring prices in the prices array. The price attribute on the subscription in Cloud Firestore will be equal to the first item in the prices array: price === prices[0].

Note that the Stripe customer portal currently does not support changing subscriptions with multiple recurring prices. In this case the portal will only offer the option to cancel the subscription.
Start a subscription via the Stripe Dashboard or API

Since version 0.1.7 the extension also syncs subscriptions that were not created via Stripe Checkout, e.g. via the Stripe Dashboard or via Elements and the API.

In order for this to work, Firebase Authentication users need to be synced with Stripe customer objects and the customers collection in Cloud Firestore (new configuration added in version 0.1.7).
Get the customer’s subscription

Subscription details are synced to the subscriptions sub-collection in the user’s corresponding customer doc.

import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { getFirestore } from 'firebase/firestore';

const db = getFirestore();

const subscriptionsQuery = query(
  collection(db, "customers", currentUser.uid, "subscriptions"),
  where("status", "in", ["trialing", "active"])
);

onSnapshot(subscriptionsQuery, (snapshot) => {
  // In this implementation we only expect one active or trialing subscription to exist.
  const doc = snapshot.docs[0];
  console.log(doc.id, " => ", doc.data());
});

Redirect to the customer portal

Once a customer is subscribed you should show them a button to access the customer portal to view their invoices and manage their payment & subscription details. When the user clicks that button, call the createPortalLink function to get a portal link for them, then redirect them.

import { getFunctions, httpsCallable } from 'firebase/functions';

const functions = getFunctions();
const createPortalLink = httpsCallable(functions, 'ext-firestore-stripe-payments-createPortalLink');

const { data } = await createPortalLink({
  returnUrl: window.location.origin,
  locale: "auto", // Optional, defaults to "auto"
  configuration: "bpc_1JSEAKHYgolSBA358VNoc2Hs", // Optional ID of a portal configuration: https://stripe.com/docs/api/customer_portal/configuration
});
window.location.assign(data.url);

Delete User Data

You have the option to automatically delete customer objects in Stripe by setting the deletion option in the configuration to “Auto delete”. In that case, when a user is deleted in Firebase Authentication, the extension will delete their customer object in Stripe which will immediately cancel all subscriptions for the user.

The extension will not delete any data from Cloud Firestore. Should you wish to delete the customer data from Cloud Firestore, you can use the Delete User Data extension built by the Firebase team.
Monitoring

As a best practice, you can monitor the activity of your installed extension, including checks on its health, usage, and logs.

Access the Stripe dashboard to manage all aspects of your Stripe account.

Enjoy and please submit any feedback and feature requests on GitHub!
