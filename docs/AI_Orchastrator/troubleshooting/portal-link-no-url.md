# Troubleshooting: Portal Link "No portal URL in response"

## Problem

When attempting to create a Stripe Customer Portal link via `/api/subscriptions/portal-link`, the API returns an error:
```
Error: No portal URL in response
```

This error occurs even though:
- The user is authenticated
- The Firebase Extension function is being called successfully (HTTP 200)
- The response is received but doesn't contain the expected URL structure

## Root Cause

Firebase callable functions can return data in different formats when called via HTTP (as opposed to using the Firebase SDK). The response structure may vary depending on:
- How the Firebase Extension formats its response
- Whether the function is called via HTTP vs. SDK
- The specific version of the Firebase Extension

## Solution

### Enhanced Error Handling and Logging

The portal-link route has been updated with:

1. **Comprehensive Response Parsing**: Handles multiple possible response formats:
   - `result.data.url` (standard callable format)
   - `result.url` (direct format)
   - `result.result?.url` (nested format)
   - `result.result?.data?.url` (double nested)
   - `result.data` (if data is the URL string itself)

2. **Enhanced Logging**: The route now logs:
   - Full response structure (first 500 characters)
   - Response keys and nested structure
   - Whether `data`, `url`, or `result` fields exist
   - Complete error details when URL is not found

3. **Better Error Messages**: Error messages now include a snippet of the actual response structure to aid debugging

### Location

**File:** `project/app/api/subscriptions/portal-link/route.ts`

### Code Changes

The route now:
- Logs the full response structure for debugging
- Checks for errors in the response before parsing
- Tries multiple response format patterns
- Provides detailed error messages with response structure

## Verification

1. **Check Logs**: When the error occurs, check the application logs for:
   ```
   Firebase Extension response received
   ```
   This will show the actual response structure.

2. **Verify Response Format**: Look for the logged `responseStructure` to understand how the Firebase Extension is returning data.

3. **Test Portal Link**: Try creating a portal link again and check if the enhanced parsing resolves the issue.

## Common Issues and Solutions

### Issue: Response format is different than expected

**Solution**: The enhanced code now handles multiple formats. If a new format is discovered:
1. Check the logs for the actual response structure
2. Add the new format pattern to the `portalUrl` extraction logic
3. Update this documentation

### Issue: Firebase Extension function not accessible

**Symptoms**: HTTP errors (4xx, 5xx) instead of "No portal URL" error

**Solution**: 
- Verify the function URL is correct: `https://[region]-[project-id].cloudfunctions.net/ext-firestore-stripe-payments-createPortalLink`
- Check that `FIREBASE_PROJECT_ID` environment variable is set correctly
- Verify the Firebase Extension is installed and deployed
- Ensure the region matches the Extension's deployment region

### Issue: Authentication token invalid

**Symptoms**: 401 Unauthorized errors

**Solution**:
- Verify the Firebase ID token is being passed correctly
- Check that the token hasn't expired
- Ensure the user has an active subscription in Firestore

## Next Steps

If the issue persists after these changes:

1. **Check Firebase Extension Logs**: 
   - Go to Firebase Console → Functions
   - Check logs for `ext-firestore-stripe-payments-createPortalLink`
   - Look for errors or warnings

2. **Verify Extension Configuration**:
   - Ensure the Stripe Extension is properly configured
   - Check that the Extension has access to create portal sessions
   - Verify Stripe API keys are correct

3. **Test Direct Extension Call**:
   - Try calling the Extension function directly using Firebase SDK (if possible)
   - Compare response formats between HTTP and SDK calls

4. **Contact Support**: If the response format is unexpected, you may need to:
   - Check Firebase Extension documentation for the specific version
   - Consider updating the Extension
   - File an issue with Firebase/Stripe Extension support

---

*Last updated: 2025-12-05*
