# App Dir

Contains all the frontend code, and functionality to make them work

# Features Dir

Contains service level functionality used by the frontend and the backend to make it work

# Infrastructure dir

Contains database and migration logic

# Public dir

COntains templates and images

# Shared dir

contains shared components ( calculator, analytics, layout, marketing) etc
Need to figure out if these components are actually shared or not, remove them if not

constants

hooks

middleware (API Routing)

Shared services (should we move these?) - these are external services different from features because they are used in the application

It then has utils


So to recap

app has the frontend logic and also the /api, they both use features which have specific level logic for services integral to the app, shared holds everything else like shared components etc


---------

Questions to answer:

How does authentication work?

Admin and regular users are differentiate by a role - admin role. They use the exact same accounts.
We have a sign in and a sign up page.

Sign-in page - 
On the sign in page, users enter a password or email, we have the useAuth by firebase to handle the auth, it gives us the regular sign in and signinwithgoogle - rest is standard react code

Sign-up page - 
Same thing but has sign up logic, has confirmation

Features/auth

Auth guard - This is just a giant useeffect that does all the functionality

If its an auth route or public, the useeffect will return immediately with isverified as true, this is misleading as the user is not actually verified

I fixed that issue.
The rest of the auth gaurd, is just checking if firebase returned a user, if yes, we go forward, for admin flow, we check the role claim, if yes we go forward, if not we use the API, if the api doesn't work, we just reject them

Firebase provider (This is the main auth logic)

We get these from firebase itself:

User, OnAuthStateChanged, SignInWithEmailAndPassword, CreateUserWithEmailAndPassword, SignOut, updateProfile, signInWithPopup, GoogleAuthProvider

We create an Auth Context with the type of

- user
- loading
- SignIn
- SignUp
- SIgnInWithGoogle
- logout
- getIdToken

We export useAuth, and it just returns a context, we can useContext() on the auth context we create.
This is a hook so we can access the authentication context. It must be used within a firebase provider

FireBaseProvider - this is a component wrapper, we put it at the root of the project

It has a user useState. We have a useeffect for whenever the authstatechanges, it sets the user and loading to false.
We have a signin method, it calls the signinwithemailandpassword from firebase
the signup method, calls createuserwithemailandpassword, if we pass in a name, we call the updateprofile part.
For signinwithgoogle, we get the GoogleAuthProvider from firebase and call SignInWithPop with that passed in.
For logout, we just call signout.
For getIdToken, I feel like we should remove this, as it only serves as a getter, it just adds unneeded complexity.

For all of these we pass the `auth` into each sign ins

Firebase SDK Persistence: The Firebase Authentication SDK automatically persists the user's session (typically using IndexedDB or localStorage in the browser). You don't see this code here because it's handled internally by the firebase/auth library.
State Restoration on Load:
When the user refreshes the page, the application reloads and the 
FirebaseProvider
 component mounts.
The useEffect hook on line 67 runs immediately.
It calls onAuthStateChanged(auth, ...) (line 68).
Because the session is persisted by the SDK, Firebase detects the existing session and immediately triggers the callback with the user object.
setUser(user) (line 73) is called, restoring the user's state in your React application.
Essentially, Firebase remembers the user for you, and your useEffect simply asks "Is anyone still logged in?" as soon as the app wakes up.

How does payments currently work?

- Subscription




- Order

What does the feature directory do differently from the shared directory? Could we move feature logic directly into the folders in the /app? Because if they use shared stuff, wouldnt it make sense to just put it in shared, and remove this extra directory that makes things confusing?

