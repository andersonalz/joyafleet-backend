CREATE TABLE "NewsletterSubscription" (
  "email" TEXT NOT NULL,
  "locale" "Locale" NOT NULL,
  "consentAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "NewsletterSubscription_pkey" PRIMARY KEY ("email")
);
