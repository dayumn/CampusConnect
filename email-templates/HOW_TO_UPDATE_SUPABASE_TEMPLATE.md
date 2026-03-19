# How to Update Supabase Email Template

## Steps to Update

### 1. Open Supabase Dashboard
1. Go to your Supabase project: https://app.supabase.com
2. Select your project (Campus Connect)

### 2. Navigate to Email Templates
1. Click **Authentication** in the left sidebar
2. Click **Email Templates**
3. Select **"Confirm signup"** from the template dropdown

### 3. Replace the Template
1. You'll see the current email template HTML
2. **Delete all the existing HTML**
3. Open `confirm-signup.html` in this folder
4. **Copy ALL the HTML** from that file
5. **Paste it** into the Supabase email template editor
6. Click **Save** at the bottom

### 4. Test the Template (Optional)
1. You can click **"Send test email"** button in Supabase
2. Enter your email address
3. Check your inbox to see how the email looks

## Important Notes

### The `{{ .Token }}` Variable
- Supabase automatically replaces `{{ .Token }}` with the actual 6-digit verification code
- When you use `signInWithOtp()` in your code, Supabase generates the token
- This is different from `{{ .ConfirmationURL }}` which was used for link-based verification

### Template Variables Available
- `{{ .Token }}` - The 6-digit verification code (what we're using)
- `{{ .Email }}` - The user's email address
- `{{ .ConfirmationURL }}` - Confirmation link (not needed for our code-based flow)
- `{{ .SiteURL }}` - Your site URL

## What Changed?
- ❌ **Removed:** "Confirm Email Address" button with link
- ❌ **Removed:** "Copy and paste this link" section
- ✅ **Added:** Large, prominent 6-digit code display box
- ✅ **Added:** "10 minutes" expiry notice
- ✅ **Updated:** Security notice to mention code expiry

## Visual Changes
The new template shows:
- A beautiful gradient box (light blue) with the 6-digit code
- Code displayed in large, monospace font (like Courier New)
- "Your Verification Code" label above the code
- Clear expiry notice (10 minutes)
- Security reminder not to share the code

## After Updating

Once you save the template in Supabase:
1. The new design will be used for all signup emails
2. Users will receive the 6-digit code instead of a link
3. They'll enter the code in your app's verification screen
4. Much more reliable than deep linking!

## Troubleshooting

**If the code doesn't appear in the email:**
- Make sure you saved the template in Supabase
- Check that `{{ .Token }}` is in the template (case-sensitive)
- Verify your code is using `signInWithOtp()` not `signUp()`

**If the email looks broken:**
- Make sure you copied ALL the HTML including `<!DOCTYPE html>`
- Don't modify the HTML structure, only change text if needed
- Test with "Send test email" button in Supabase

**If emails aren't sending:**
- Check Authentication → Settings → SMTP settings
- Verify your project's email sending is enabled
- Check the Supabase logs for errors
