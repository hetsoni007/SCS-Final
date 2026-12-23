# Website audit

Source: local static export, Chrome with reduced motion. Baseline commit 307c8f5. Live homepage and GoodFirms listing were also inspected.

| URL | Severity | Finding | Action and status |
|---|---|---|---|
| / | High | Eight-week promise and narrow offer | Updated hero and planning guidance |
| /about/ and site schema | High | Founder described as lead engineer | Updated role and biography |
| /work/ and case studies | High | Duplicate retail title, unclear rating and unqualified results | Differentiated projects, removed rating and unverified metrics from case data |
| /app-cost-calculator/ and related articles | High | Estimates conflict with starting prices | Added price floors and custom quotes for advanced scope |
| All enquiry forms | High | Missing endpoint could report success | Return failure and retain inputs |
| /services/ | Medium | Missing specialist service links | Added service directory and pricing guide |
| /privacy/ | High | Sharing statement omitted measurement providers | Updated disclosure; legal review required |
| All routes | High | Vulnerable production dependencies | Updated Next.js and Zod; npm audit clean |
| Mobile pages | Medium | Long labels overflowed at 320px | Added wrapping and checked layouts |
| Static export | High | Windows path handling moved standalone demos | Normalised paths |
| /contact/ and booking | Medium | Consultation duration unverified | Removed duration from booking labels; external fallback retained |

## Route inventory

| URL | HTTP | H1 | Description | Canonical |
|---|---:|---:|---|---|
| / | 200 | 1 | Present | Present |
| /blog/ | 200 | 1 | Present | Present |
| /hire/ | 200 | 1 | Present | Present |
| /work/ | 200 | 1 | Present | Present |
| /about/ | 200 | 1 | Present | Present |
| /thanks/ | 200 | 1 | Present | Present |
| /contact/ | 200 | 1 | Present | Present |
| /privacy/ | 200 | 1 | Present | Present |
| /services/ | 200 | 1 | Present | Present |
| /app-quote/ | 200 | 1 | Present | Present |
| /ui-ux-design/ | 200 | 1 | Present | Present |
| /campaign/mvp/ | 200 | 1 | Present | Present |
| /work/store-ops/ | 200 | 1 | Present | Present |
| /api-development/ | 200 | 1 | Present | Present |
| /mvp-development/ | 200 | 1 | Present | Present |
| /work/hr-payroll/ | 200 | 1 | Present | Present |
| /work/retail-ops/ | 200 | 1 | Present | Present |
| /saas-development/ | 200 | 1 | Present | Present |
| /app-scoping-guide/ | 200 | 1 | Present | Present |
| /react-development/ | 200 | 1 | Present | Present |
| /work/ride-hailing/ | 200 | 1 | Present | Present |
| /work/web3-creator/ | 200 | 1 | Present | Present |
| /ai-app-development/ | 200 | 1 | Present | Present |
| /nextjs-development/ | 200 | 1 | Present | Present |
| /nodejs-development/ | 200 | 1 | Present | Present |
| /work/fan-investing/ | 200 | 1 | Present | Present |
| /app-audit-checklist/ | 200 | 1 | Present | Present |
| /app-budget-template/ | 200 | 1 | Present | Present |
| /app-cost-calculator/ | 200 | 1 | Present | Present |
| /ai-agent-development/ | 200 | 1 | Present | Present |
| /cloud-cost-calculator/ | 200 | 1 | Present | Present |
| /campaign/react-native/ | 200 | 1 | Present | Present |
| /ai-automation-services/ | 200 | 1 | Present | Present |
| /mern-stack-development/ | 200 | 1 | Present | Present |
| /mobile-app-maintenance/ | 200 | 1 | Present | Present |
| /retail-app-development/ | 200 | 1 | Present | Present |
| /fintech-app-development/ | 200 | 1 | Present | Present |
| /react-native-consulting/ | 200 | 1 | Present | Present |
| /software-project-rescue/ | 200 | 1 | Present | Present |
| /white-label-development/ | 200 | 1 | Present | Present |
| /blog/app-cost-estimator/ | 200 | 1 | Present | Present |
| /blog/ci-cd-react-native/ | 200 | 1 | Present | Present |
| /devops-cloud-engineering/ | 200 | 1 | Present | Present |
| /blog/can-ai-build-my-app/ | 200 | 1 | Present | Present |
| /blog/how-to-scope-an-app/ | 200 | 1 | Present | Present |
| /blog/mvp-tech-stack-2026/ | 200 | 1 | Present | Present |
| /campaign/wordpress-india/ | 200 | 1 | Present | Present |
| /work/creator-marketplace/ | 200 | 1 | Present | Present |
| /work/healthcare-staffing/ | 200 | 1 | Present | Present |
| /website-development-india/ | 200 | 1 | Present | Present |
| /blog/app-maintenance-cost/ | 200 | 1 | Present | Present |
| /devops-maturity-assessment/ | 200 | 1 | Present | Present |
| /hr-payroll-app-development/ | 200 | 1 | Present | Present |
| /blog/super-app-development/ | 200 | 1 | Present | Present |
| /custom-software-development/ | 200 | 1 | Present | Present |
| /web-application-development/ | 200 | 1 | Present | Present |
| /mobile-app-development-india/ | 200 | 1 | Present | Present |
| /react-native-app-development/ | 200 | 1 | Present | Present |
| /ride-hailing-app-development/ | 200 | 1 | Present | Present |
| /blog/app-monetization-models/ | 200 | 1 | Present | Present |
| /work/decision-rules-platform/ | 200 | 1 | Present | Present |
| /blog/how-long-to-build-an-app/ | 200 | 1 | Present | Present |
| /blog/mobile-app-cost-examples/ | 200 | 1 | Present | Present |
| /blog/nextjs-saas-architecture/ | 200 | 1 | Present | Present |
| /work/spec-driven-architecture/ | 200 | 1 | Present | Present |
| /blog/aws-cloud-migration-guide/ | 200 | 1 | Present | Present |
| /blog/expo-sdk-57-upgrade-guide/ | 200 | 1 | Present | Present |
| /blog/mvp-app-development-guide/ | 200 | 1 | Present | Present |
| /blog/mvp-to-product-market-fit/ | 200 | 1 | Present | Present |
| /blog/on-device-ai-react-native/ | 200 | 1 | Present | Present |
| /react-native-app-development-uk/ | 200 | 1 | Present | Present |
| /blog/app-development-cost-india/ | 200 | 1 | Present | Present |
| /blog/app-store-launch-checklist/ | 200 | 1 | Present | Present |
| /campaign/ai-automation-services/ | 200 | 1 | Present | Present |
| /react-native-app-development-usa/ | 200 | 1 | Present | Present |
| /blog/ai-chatbot-app-react-native/ | 200 | 1 | Present | Present |
| /blog/wordpress-vs-custom-website/ | 200 | 1 | Present | Present |
| /blog/ai-app-development-cost-2026/ | 200 | 1 | Present | Present |
| /blog/android-app-development-cost/ | 200 | 1 | Present | Present |
| /blog/core-elements-of-an-ai-agent/ | 200 | 1 | Present | Present |
| /blog/hire-react-native-developers/ | 200 | 1 | Present | Present |
| /blog/react-native-vs-flutter-2026/ | 200 | 1 | Present | Present |
| /blog/shopify-leaving-react-native/ | 200 | 1 | Present | Present |
| /blog/wordpress-website-cost-india/ | 200 | 1 | Present | Present |
| /react-native-app-development-dubai/ | 200 | 1 | Present | Present |
| /blog/ai-agent-development-services/ | 200 | 1 | Present | Present |
| /blog/bsa-aml-software-build-vs-buy/ | 200 | 1 | Present | Present |
| /blog/build-vs-buy-ai-cto-framework/ | 200 | 1 | Present | Present |
| /blog/dpdp-act-app-compliance-india/ | 200 | 1 | Present | Present |
| /blog/mobile-app-security-checklist/ | 200 | 1 | Present | Present |
| /blog/native-vs-cross-platform-2026/ | 200 | 1 | Present | Present |
| /blog/wordpress-seo-speed-checklist/ | 200 | 1 | Present | Present |
| /campaign/website-development-india/ | 200 | 1 | Present | Present |
| /wordpress-website-development-india/ | 200 | 1 | Present | Present |
| /blog/ai-react-native-app-development/ | 200 | 1 | Present | Present |
| /blog/react-native-push-notifications/ | 200 | 1 | Present | Present |
| /blog/rbi-fintech-app-compliance-india/ | 200 | 1 | Present | Present |
| /blog/react-native-chatgpt-integration/ | 200 | 1 | Present | Present |
| /blog/react-native-consulting-services/ | 200 | 1 | Present | Present |
| /campaign/mobile-app-development-india/ | 200 | 1 | Present | Present |
| /blog/react-native-app-development-cost/ | 200 | 1 | Present | Present |
| /blog/validate-app-idea-before-building/ | 200 | 1 | Present | Present |
| /blog/woocommerce-payment-gateway-india/ | 200 | 1 | Present | Present |
| /blog/hire-react-native-developers-india/ | 200 | 1 | Present | Present |
| /blog/react-native-new-architecture-2026/ | 200 | 1 | Present | Present |
| /blog/kotlin-multiplatform-vs-react-native/ | 200 | 1 | Present | Present |
| /blog/mobile-app-development-cost-breakdown/ | 200 | 1 | Present | Present |
| /blog/react-native-app-audit-rescue-or-rewrite/ | 200 | 1 | Present | Present |

Standalone demos and the error document were checked for HTTP response separately. External links, every individual content claim and production integrations require owner verification.