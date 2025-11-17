.
├── .dockerignore
├── .env
├── .env.local
├── .env.production
├── .gitignore
├── Dockerfile
├── README.md
├── app
│   ├── (main)
│   │   ├── about
│   │   │   ├── ApproachSection.tsx
│   │   │   ├── CallToActionSection.tsx
│   │   │   ├── CertificationsSection.tsx
│   │   │   ├── HeroSection.tsx
│   │   │   ├── MissionSection.tsx
│   │   │   ├── StorySection.tsx
│   │   │   ├── TeamSection.tsx
│   │   │   └── page.tsx
│   │   ├── cart
│   │   │   ├── loading.tsx
│   │   │   └── page.tsx
│   │   ├── checkout
│   │   │   ├── AdditionalInformationForm.tsx
│   │   │   ├── AddressInformationForm.tsx
│   │   │   ├── ContactInformationForm.tsx
│   │   │   ├── NeedAssistance.tsx
│   │   │   ├── OrderSummary.tsx
│   │   │   ├── WhatHappensNext.tsx
│   │   │   └── page.tsx
│   │   ├── contact
│   │   │   └── page.tsx
│   │   ├── faq
│   │   │   └── page.tsx
│   │   ├── privacy
│   │   │   └── page.tsx
│   │   ├── terms
│   │   │   └── page.tsx
│   │   └── therapies
│   │   ├── loading.tsx
│   │   └── page.tsx
│   ├── admin
│   │   ├── (auth)
│   │   │   ├── login
│   │   │   │   └── page.tsx
│   │   │   └── signup
│   │   │   └── page.tsx
│   │   └── (main)
│   │   ├── appointments
│   │   │   └── page.tsx
│   │   ├── contactmessages
│   │   │   └── page.tsx
│   │   ├── customers
│   │   │   └── page.tsx
│   │   ├── dashboard
│   │   │   └── page.tsx
│   │   ├── developer
│   │   │   └── page.tsx
│   │   ├── layout.tsx
│   │   ├── orders
│   │   │   └── page.tsx
│   │   ├── products
│   │   │   └── page.tsx
│   │   └── settings
│   │   └── page.tsx
│   ├── api
│   │   ├── admin
│   │   │   └── signup
│   │   │   └── route.ts
│   │   ├── analytics
│   │   │   └── conversion-rate
│   │   │   └── route.ts
│   │   ├── appointments
│   │   │   ├── completed-count
│   │   │   │   └── route.ts
│   │   │   ├── route.ts
│   │   │   └── webhook
│   │   │   └── route.ts
│   │   ├── auth
│   │   │   ├── [...nextauth]
│   │   │   │   └── route.ts
│   │   │   ├── authOptions.ts
│   │   │   └── session
│   │   │   └── route.ts
│   │   ├── categories
│   │   │   └── route.ts
│   │   ├── contactmessages
│   │   │   └── route.ts
│   │   ├── keep-alive
│   │   │   └── route.ts
│   │   ├── orders
│   │   │   ├── route.ts
│   │   │   └── total-revenue
│   │   │   └── route.ts
│   │   ├── therapies
│   │   │   └── route.ts
│   │   ├── upload
│   │   │   └── route.ts
│   │   ├── upload2
│   │   │   └── route.ts
│   │   └── users
│   │   ├── create-user
│   │   │   └── route.ts
│   │   ├── customers-count
│   │   │   └── route.ts
│   │   ├── me
│   │   │   └── route.ts
│   │   └── route.ts
│   ├── favicon.ico
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components
│   ├── AnimatedSection.tsx
│   ├── CartContext.tsx
│   ├── CartModal.tsx
│   ├── FooterCustom.tsx
│   ├── NavBar.tsx
│   ├── ThemeProviderWrapper.tsx
│   ├── appointments
│   │   ├── appointment-form.tsx
│   │   ├── appointments-list.tsx
│   │   └── appointments-view.tsx
│   ├── customers
│   │   ├── customers-list.tsx
│   │   ├── customers-view.tsx
│   │   └── edit-customer-modal.tsx
│   ├── dashboard
│   │   ├── HelpModal.tsx
│   │   ├── dashboard-layout.tsx
│   │   └── dashboard-view.tsx
│   ├── landingpage
│   │   └── popular-therapies.tsx
│   ├── orders
│   │   ├── helper
│   │   │   ├── order-products-button.tsx
│   │   │   ├── order-products-modal.tsx
│   │   │   ├── therapy-data.ts
│   │   │   └── therapy-selector.tsx
│   │   ├── order-form.tsx
│   │   ├── orders-list.tsx
│   │   ├── orders-view.tsx
│   │   └── recent-orders-list.tsx
│   ├── products
│   │   ├── formhelper
│   │   │   ├── CategorySelector.tsx
│   │   │   ├── DescriptionTextareas.tsx
│   │   │   ├── ImageUpload.tsx
│   │   │   ├── NumericInputs.tsx
│   │   │   ├── StatusSwitches.tsx
│   │   │   └── product-types.ts
│   │   ├── product-form.tsx
│   │   ├── products-list.tsx
│   │   └── products-view.tsx
│   └── ui
│   ├── accordion.tsx
│   ├── alert-dialog.tsx
│   ├── alert.tsx
│   ├── aspect-ratio.tsx
│   ├── avatar.tsx
│   ├── badge.tsx
│   ├── breadcrumb.tsx
│   ├── button.tsx
│   ├── calendar.tsx
│   ├── card.tsx
│   ├── chart.tsx
│   ├── checkbox.tsx
│   ├── collapsible.tsx
│   ├── command.tsx
│   ├── context-menu.tsx
│   ├── dialog.tsx
│   ├── drawer.tsx
│   ├── dropdown-menu.tsx
│   ├── form.tsx
│   ├── hover-card.tsx
│   ├── input-otp.tsx
│   ├── input.tsx
│   ├── label.tsx
│   ├── menubar.tsx
│   ├── navigation-menu.tsx
│   ├── pagination.tsx
│   ├── popover.tsx
│   ├── progress.tsx
│   ├── radio-group.tsx
│   ├── resizable.tsx
│   ├── scroll-area.tsx
│   ├── select.tsx
│   ├── separator.tsx
│   ├── sheet.tsx
│   ├── sidebar.tsx
│   ├── skeleton.tsx
│   ├── slider.tsx
│   ├── sonner.tsx
│   ├── switch.tsx
│   ├── table.tsx
│   ├── tabs.tsx
│   ├── textarea.tsx
│   ├── toggle-group.tsx
│   ├── toggle.tsx
│   └── tooltip.tsx
├── components.json
├── docker-compose.yml
├── eslint.config.mjs
├── helper
│   ├── folder_structure.md
│   └── instructions.md
├── hooks
│   └── use-mobile.ts
├── lib
│   ├── auth
│   │   └── requireAdmin.ts
│   ├── db
│   │   └── redis.ts
│   ├── generated
│   │   └── prisma
│   │   ├── client.d.ts
│   │   ├── client.js
│   │   ├── default.d.ts
│   │   ├── default.js
│   │   ├── edge.d.ts
│   │   ├── edge.js
│   │   ├── index-browser.js
│   │   ├── index.d.ts
│   │   ├── index.js
│   │   ├── package.json
│   │   ├── query_engine-windows.dll.node
│   │   ├── runtime
│   │   │   ├── edge-esm.js
│   │   │   ├── edge.js
│   │   │   ├── index-browser.d.ts
│   │   │   ├── index-browser.js
│   │   │   ├── library.d.ts
│   │   │   ├── library.js
│   │   │   ├── react-native.js
│   │   │   └── wasm.js
│   │   ├── schema.prisma
│   │   ├── wasm.d.ts
│   │   └── wasm.js
│   ├── prisma.ts
│   ├── rate-limit
│   │   └── rate-limit-redis.ts
│   └── utils
│   ├── encryption.ts
│   ├── envUtil.ts
│   ├── mock.ts
│   └── utils.ts
├── middleware.ts
├── next-env.d.ts
├── next.config.ts
├── package.json
├── postcss.config.mjs
├── prisma
│   ├── migrations
│   │   ├── 20250505024956_init
│   │   │   └── migration.sql
│   │   ├── 20250505043000_init
│   │   │   └── migration.sql
│   │   ├── 20250506022353_init
│   │   │   └── migration.sql
│   │   ├── 20250507030141_add_category_model
│   │   │   └── migration.sql
│   │   ├── 20250509001715_add_order_therapy_quantity
│   │   │   └── migration.sql
│   │   ├── 20250510170828_add_contact_message_model
│   │   │   └── migration.sql
│   │   └── migration_lock.toml
│   └── schema.prisma
├── public
│   ├── abouttherapy.jpg
│   ├── didi.webp
│   ├── green.png
│   ├── ivtherapybanner.avif
│   ├── odeyemi.jpeg
│   ├── placeholder-logo.png
│   ├── placeholder-logo.svg
│   ├── placeholder-user.jpg
│   ├── placeholder.jpg
│   └── placeholder.svg
├── tailwind.config.ts
├── tsconfig.json
└── tsconfig.tsbuildinfo

76 directories, 205 files
