# Deployment guide

Use Node 26 and npm ci. Run npm run typecheck, npm run lint and node --test --test-isolation=none tests/models.test.mjs backend/inquiry/index.test.mjs.

For static output set STATIC_EXPORT=1 and run npm run build:static in an environment that supports the project shell syntax, or use the existing PowerShell build commands with Next.js and scripts/prepare-static.mjs. Serve dist with npm run serve:dist.

Configure the public enquiry endpoint and lead endpoint before building. See .env.example for public settings. Backend credentials belong in the Lambda environment or secret store. Configure API Gateway CORS, rate limiting, email delivery and consent settings. Test on an authorised staging environment. The existing scripts/deploy-aws.sh describes the S3 and CloudFront deployment path.

Owner approval is required before production deployment. Verify redirects, security headers, external booking and actual delivery on staging.
