# Email Templates Setup Guide

This folder contains professional HTML email templates for Campus Connect authentication flows.

## 📧 Templates Included

1. **confirm-signup.html** - Email confirmation for new sign-ups
2. **magic-link.html** - Passwordless login link
3. **reset-password.html** - Password reset email

## 🚀 How to Set Up in Supabase

### Step 1: Access Email Templates

1. Go to your [Supabase Dashboard](https://app.supabase.com)
2. Select your project
3. Navigate to **Authentication** → **Email Templates** in the left sidebar

### Step 2: Configure Each Template

#### For "Confirm signup" template:
1. Click on **Confirm signup** in the template list
2. Copy the content from `confirm-signup.html`
3. Paste it into the template editor
4. Save the template

#### For "Magic Link" template:
1. Click on **Magic Link** in the template list
2. Copy the content from `magic-link.html`
3. Paste it into the template editor
4. Save the template

#### For "Reset Password" template:
1. Click on **Reset Password** in the template list
2. Copy the content from `reset-password.html`
3. Paste it into the template editor
4. Save the template

### Step 3: Configure Email Settings

1. Go to **Authentication** → **Settings**
2. Under **SMTP Settings**, configure your email provider:
   - **Option A (Recommended for Production):** Use a custom SMTP provider like:
     - SendGrid
     - AWS SES
     - Mailgun
     - Resend
   - **Option B (Development):** Use Supabase's built-in email (limited to 3 emails/hour)

### Step 4: Test Your Emails

```javascript
// Test signup email
const { data, error } = await supabase.auth.signUp({
  email: 'test@example.com',
  password: 'your-password'
})

// Test password reset email
const { data, error } = await supabase.auth.resetPasswordForEmail(
  'test@example.com'
)

// Test magic link
const { data, error } = await supabase.auth.signInWithOtp({
  email: 'test@example.com'
})
```

## 🎨 Customization

### Variables Available in Templates

Supabase provides these variables you can use:

- `{{ .ConfirmationURL }}` - The confirmation/action URL
- `{{ .Token }}` - The confirmation token
- `{{ .TokenHash }}` - The hashed token
- `{{ .SiteURL }}` - Your site URL
- `{{ .Email }}` - User's email address

### Color Scheme

Current theme uses Campus Connect blue palette:
- Primary: `#1e3a8a`
- Secondary: `#2563eb`
- Light: `#3b82f6`

To change colors, find and replace these hex codes in the HTML files.

## 📱 Email Client Compatibility

These templates are tested and work with:
- ✅ Gmail (Desktop & Mobile)
- ✅ Apple Mail (iOS & macOS)
- ✅ Outlook (Desktop & Web)
- ✅ Yahoo Mail
- ✅ ProtonMail
- ✅ Most modern email clients

## 🔒 Security Best Practices

1. **Always use HTTPS** for confirmation URLs
2. **Set appropriate token expiry times** in Supabase settings:
   - Email confirmation: 24 hours (default)
   - Password reset: 1 hour (recommended)
   - Magic link: 1 hour (recommended)
3. **Use custom SMTP** in production for better deliverability
4. **Add SPF/DKIM records** to your domain to prevent emails going to spam

## 📝 Redirect URLs Configuration

In Supabase Dashboard → Authentication → URL Configuration:

1. **Site URL**: Your production URL (e.g., `https://campusconnect.com`)
2. **Redirect URLs**: Add allowed redirect URLs:
   ```
   https://yourdomain.com/**
   exp://localhost:8081/** (for Expo development)
   ```

## 🧪 Testing Checklist

- [ ] Test signup confirmation email
- [ ] Test password reset email
- [ ] Test magic link email
- [ ] Verify all links work correctly
- [ ] Check email appearance on mobile devices
- [ ] Test with different email clients
- [ ] Verify emails don't go to spam
- [ ] Test token expiry behavior

## 📚 Additional Resources

- [Supabase Email Templates Docs](https://supabase.com/docs/guides/auth/auth-email-templates)
- [Email HTML Best Practices](https://www.emailonacid.com/blog/article/email-development/email-development-best-practices-2/)
- [Litmus Email Testing Tool](https://litmus.com/)

## 💡 Tips

- Test emails in spam folders initially
- Use a dedicated sending domain for better deliverability
- Monitor email bounce rates in your SMTP provider
- Consider using a service like [Mail-Tester](https://www.mail-tester.com/) to check spam scores
