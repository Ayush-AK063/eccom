# Storefront (my-project) — Page Specification

Customer-facing website. Base URL (local): `http://localhost:5173`

Every page shares the same **Header** (top) and **Footer** (bottom). Routes are defined in `my-project/src/App.jsx`.

## Page list

| # | URL | Page | Login needed |
|---|---|---|---|
| 1 | `/` | Home | No |
| 2 | `/productListing` | Product listing (all / by category / by price) | No |
| 3 | `/search?q=<text>` | Search results (same page as listing) | No |
| 4 | `/product/:id` | Product details | No |
| 5 | `/compare` | Compare products | No |
| 6 | `/cart` | Cart | Yes |
| 7 | `/checkout` | Checkout | Yes |
| 8 | `/order/success` | Order placed | Yes |
| 9 | `/order/failed` | Order failed | Yes |
| 10 | `/my-account` | My profile + change password | Yes |
| 11 | `/my-address` | Saved addresses | Yes |
| 12 | `/my-list` | Wishlist | Yes |
| 13 | `/my-orders` | Order history | Yes |
| 14 | `/login` | Login | No |
| 15 | `/register` | Create account | No |
| 16 | `/verify` | OTP verification | No |
| 17 | `/forgot-password` | Set new password | No |
| 18 | `/blog` | Blog list (featured post, tags, search) | No |
| 19 | `/blog/:id` | Blog post | No |
| 20 | `/store/:slug` | Seller (owner) store page | No |
| 21 | `/collection/:slug` | Collection (from Home builder) | No |
| 22 | `/page/:slug` | Info / policy page (About, FAQ, Terms…) | No |

---

## Global layout

### Header — `components/Header`
1. **Top strip** (thin, ~32px): offer text on the left ("Get up to 50% off new season styles…"), *Help Center* and *Order Tracking* links on the right.
2. **Main bar:** logo → `/`, search box (live suggestions from `/api/product/search-suggestions`, Enter goes to `/search?q=`), *Login / Register* or the account menu (My Account, My Orders, My List, Logout), and three icon badges:
   - **Compare** → `/compare` (count from the compare list)
   - **Wishlist** → `/my-list` (count from My List)
   - **Cart** → opens the cart drawer (count of cart lines)
3. **Navigation bar:** *Shop by Categories* drawer button, category menu with hover sub-menus (sub and third-level), and the shipping line (from Store Settings) aligned right.
4. **Category drawer** (`Header/Navigation/CategoryPanel.jsx` + `components/CategoryCollapse`), opens from the left, 300px:
   - Head: menu icon + "Shop By Categories" + round close button.
   - Each category: small photo (category image, or first letter) + name + ➕ / ➖ to open sub-categories. Open category is highlighted light red.
   - Sub and third level indented with a thin grey line on the left.
   - Clicking any link closes the drawer. Footer link: *View all products →*.

**Tab title / favicon:** from Admin → Store Settings (`general.tabTitle` / `storeName – tagline`, `general.favicon`). Last values are cached in `localStorage` (`store_title`, `store_favicon`) and applied by an inline script in `index.html` before React loads. Default: "Online Store" + `public/favicon.svg`.

### Footer — `components/Footer`
All content comes from Admin → Store Settings (general, contact, social, footer) and Pages (footer group).
1. **Feature boxes** (Settings → Footer → features): icon, title, text.
2. **5 columns** (lg; 3 on tablet, 2 on small, 1 on mobile):
   - **Brand (left):** logo (`general.logo`, else `assets/logo.jpg`), about text (2 lines, full text on hover), contact in 3 short lines — address (one line), phone + email side by side, hours — then **Follow us**: WhatsApp + social icons (Facebook, Instagram, YouTube, Pinterest, X, LinkedIn — only those filled in).
   - **Shop:** All products + first 6 categories.
   - **Customer care:** pages with footer group `help` (Contact, Shipping, Returns, FAQ) + Login / Track your order (or My orders / My account when logged in).
   - **Company:** pages with group `company` (About, Careers) + Blog, Compare products, Wishlist.
   - **Newsletter:** text + email + Subscribe (`POST /api/settings/subscribe`).
3. **Bottom bar:** copyright on the **left**, legal pages (Privacy policy, Terms & conditions) on the **right**; stacked + centred on mobile. No "COD available" text (COD is per product).

### Global pop-ups
| Pop-up | Opens from | What it does |
|---|---|---|
| **Quick View modal** | "Quick view" button on any product card | Image zoom (left, grey) + details (right, scrolls on its own) + add to cart. Stacked on mobile. |
| **Cart drawer** | Cart icon in header | Lines with quantity +/−, remove, subtotal, *View Cart* / *Checkout* |
| **Address drawer** | My Address (*+ Add address* / *Edit*) / Checkout | Add or edit an address (name, phone, pincode, state, city, address line, default flag). State dropdown has all 28 states + 8 UTs. |
| **Variant picker** | *Add to Cart* on a card for a product with size / RAM / weight | Choose the option before adding |
| **Compare tray** | After adding a product to compare | Fixed bottom bar: 4 slots, *Compare now* (needs ≥2), *Clear all*, collapse tab. Hidden on `/compare`. |
| **Toasts** | Any action | Success / error messages (react-hot-toast) |

---

## 1. Home — `/`
File: `Pages/Home/index.jsx`. Sections from top to bottom:

| # | Section | Component | Data source | Behaviour / layout |
|---|---|---|---|---|
| 1 | **Hero** | `homeSliderV2` + `bannerBoxV2` | Home slides of type *Left Big Banner*, *Right Top Banner*, *Right Down Banner* | Big auto-play fade slider (70% width) with heading, title, "Starting At Only ₹X", *Shop Now*. Two stacked banners on the right (30%). Height fits one screen on desktop (`clamp(440px, 100vh − 240px, 680px)`), 460px tablet, 320px mobile. Images use `object-cover`; a dark gradient keeps text readable. |
| 2 | **Shop by Category** | `HomeCatSlider` | `/api/category` (top level) | Square tinted cards with image + name, last card is **View All**. ‹ › buttons in the header. 2.6 / 3.4 / 5 / 6 / 8 cards per view by screen size. |
| 3 | **Popular Products** | `ProductSlider` | `/api/product/getproductby-catid/:id` for the selected tab | Pill tabs, one per category. Slider of product cards. |
| 4 | **Today's Best Deals** | `DealsOfTheDay` | `POST /api/product/filters` sorted by **discount desc** | Red header bar with live countdown to midnight (resets daily) and *View all*. **Always 2 rows**: 6+6 (xl), 4+4 (lg), 3+3 (md), 2+2 (mobile). Only products with a discount. |
| 5 | **Shop by Budget** | `PriceDeals` | `filters` with `maxPrice` 99 / 299 / 499 / 999 | 4 coloured tiles "Deals under ₹X" with item count, 3 thumbnails, *Shop now* → `/productListing?maxPrice=X`. Empty tiers are hidden. |
| 6 | **Free Shipping** | inline | static | Full-width soft-pink strip: truck icon, "FREE SHIPPING", "Free Delivery Now On Your First Order and above 499", "Only ₹499". |
| 7 | **Shop by Collection** | `ShopByCollection` | Config list in the component + `public/collections/*.webp` | Bento grid: 1 large tile + 4 small (desktop). Each tile → its category listing. Tiles whose category doesn't exist are hidden. |
| 8 | **Latest Products** | `ProductSlider` | `/api/product?flag=latest` | Slider of product cards. |
| 9 | **Wide promo banner** | `AdsBannerSlider2` | Home slides of type *v2 Banner* | Fixed 4:1 strip (5:2 on mobile). |
| 10 | **Featured Products** | `ProductSlider` | `/api/product/getfeaturedproduct` | Slider of product cards. |
| 11 | **From the Blog** | `BLogItem` slider | `/api/blog` | 1 / 2 / 3 / 4 cards per view. Hidden when there are no posts. |

> The old 4:3 *v2 Banner* type was removed, and the wide banner (old *v3*) is now called *v2 Banner*.

### Product card (used everywhere) — `components/ProductItem`
- Image box 5:4 on light grey; second image fades in on hover.
- `-X%` discount pill (top-left). **Heart (wishlist) always visible** (top-right); **Compare** and **Quick view** slide in on hover.
- Brand (small grey caps) → name (1 line, ellipsis) → rating + number → price (bold) + old price (struck).
- Slim outlined **Add to Cart** (fills red on hover). When the item is in the cart it becomes a `− qty +` control.
- Equal height across a row.

### Product slider — `components/ProductSlider`
Free-scroll Swiper. Round ‹ › arrows appear on hover and hide at the ends. 1.6 / 2.3 / 3.3 / 4 / 6 cards per view.

---

## 2. Product Listing — `/productListing`
File: `Pages/ProductListing/index.jsx` · Data: `POST /api/product/filters`

**URL parameters** (applied on load, reset other filters):

| Param | Example | Effect |
|---|---|---|
| `catId` | `?catId=665…` | Filter by main category |
| `subCatId` | `?subCatId=…` | Filter by sub category |
| `thirdSubCatId` | `?thirdSubCatId=…` | Filter by third-level category |
| `q` | `/search?q=bag` | Text search |
| `maxPrice` / `minPrice` | `?maxPrice=499` | Price range (used by *Shop by Budget*) |

**Layout**
- Breadcrumb (Home › category / Search) + big heading ("Bags", "Results for "watch"", "All Products").
- **Left filter sidebar** (`components/sideBar`, 260px, sticky on desktop; **drawer** on mobile via *Filters* button with "Show N products"):
  - Head: *Filters* + *Clear all*. Each section collapses; a red count shows active filters.
  - **Category** (checkboxes; picking a category also lists its sub-categories), **Price** (ready ranges Under ₹499 / ₹500–999 / ₹1,000–1,999 / ₹2,000+ and Min–Max + Go), **Customer rating** (4★ / 3★ / 2★ & above), **Discount** (10 / 25 / 40 / 50% or more → `minDiscount`), **Size** (buttons, from Variant Options "Size"), **Availability** (in / out of stock).
- **Toolbar:** "Showing 1–12 of N products", *Filters* (mobile), **Sort by**: Relevance, Newest first, Price low→high, Price high→low, Biggest discount, Top rated, Name A→Z; grid / list toggle.
- **Active filter chips** under the toolbar (click ✕ to remove) + *Clear all*.
- **Grid view:** 2 / 3 / 4 columns (mobile / tablet / xl).
- **List view** (`components/ProductItemListView`), one row per product in three parts:
  1. Square image (grey), discount pill, heart, quick view on hover.
  2. Brand, name (2 lines), rating, 2-line description, size / RAM / weight chips.
  3. Price box: price + old price, "You save ₹X", stock status, slim *Add to Cart*, *Add to Compare* link.
  Tablet: price box moves under details. Mobile: small image left, everything stacked right.
- Loading: skeleton cards.
- **Pagination:** 12 per page, `‹ Previous 1 … 4 [5] 6 … 20 Next ›` + "Page X of Y"; smooth scroll to top.
- Empty state: message + *Clear filters* + *Continue shopping*.

---

## 3. Product Details — `/product/:id`
Files: `Pages/ProductDetails/index.jsx`, `reviews.jsx`, `components/ProductZoom`, `components/ProductDetails`

**Top (2 columns; stacked below 1024px)**
- **Gallery (left, sticky while scrolling):** vertical thumbnails (hover/click to switch; horizontal row on mobile), large square image on grey with hover zoom, ‹ › arrows, `2 / 3` counter, discount pill.
- **Info (right):** brand • category, product name (H1), rating + "N reviews", price block (**"From"** when variants have different prices; once all options are picked → that variant's price / MRP / % off), stock line (variant stock; "Only N left" ≤10; "Max N per order"), short description (or 3-line description), **Key highlights** (green ticks), variant options — any option the product has (Size, Colour, Storage, Flavour…), shown as buttons, **colour circles** or a dropdown as set in admin; options with no stock for the current selection are struck out / disabled, quantity `− 1 +` (max = variant stock and max-per-order), **Add to Cart**, wishlist, *Add to Compare*.
- **Sold by:** owner product → box with store logo, "Sold by <store>", *Visit store →* (`/store/:slug`). Admin product → "Sold by <Store Settings name>". (Single product API populates `vendorId` with `storeName slug logo` for the storefront.)
- **Perks box (from product data):** Free / Fast delivery + "Ships in N days", return text (e.g. "10-day replacement" / "Not returnable"), Cash on Delivery (only if COD allowed), warranty (if any).
- Picking a variant that has its own photo switches the gallery to that photo.


**Sections, stacked one below another**
1. **Description:** full text (paragraphs) + *Watch product video* link if set.
2. **Specifications:** **General** (brand, model no., category path, size/colour/RAM/weight, net quantity, in the box, availability, SKU + template fields in group "General"), then one block per specification group (from the category template, e.g. *Dimensions*, *Material*, *Nutrition (per serving)*), then **Shipping, returns & warranty** (ships in, COD, returns, warranty, package weight/size). Empty rows hidden.
3. **Manufacturer & legal info:** country of origin, manufactured / packed / imported by, month of manufacture, best before, licence no. (FSSAI/BIS/HUID), customer care.
4. **Ratings & Reviews:** left: average score, stars, "Based on N reviews", 5→1 star bars, and the write / update review form (login required). Right: review list (avatar, name, date, stars, text); first 5 shown + *Show all N reviews*.

**Similar Products:** top-rated products priced 0.5×–1.5× of this one (any category), excluding items shown below. Hidden when empty.

**More from <Category>:** product slider from the same category + *View all* → category listing.

The same `ProductZoom` + `ProductDetails` components power the **Quick View modal** (compact mode, first 4 highlights).

**Variants everywhere:** product cards show "From ₹X" for price ranges; the size popup on cards strikes out sold-out options and shows a different price next to an option; the cart / drawer / checkout use the chosen variant's price, MRP, stock and photo; Compare also lists **Colour**, all specification rows, country of origin, warranty and returns. Draft / archived products don't appear anywhere on the store (product URL → not found).

---

## 4. Compare — `/compare`
File: `Pages/Compare/index.jsx` · State: `context/CompareContext.jsx` (saved in `localStorage`, syncs across tabs)

**Rules:** max **4** products, all from the **same category**. No login needed.

- Header: breadcrumb, "Compare products", and on the right **Show only differences** toggle + **Clear all**.
- Table (horizontal scroll on small screens, sticky left column):
  - Top-left cell: compare icon, "N Products", "in <Category>".
  - Product columns: image, remove ✕, wishlist heart, brand, name, slim *Add to Cart*. Empty columns show **+ Add a product** (opens the category listing).
  - Rows: Price, MRP, Discount, Rating, Brand, Category, Availability, Size, RAM, Weight, Description. Rows empty for all products are hidden.
  - Highlights: green **Lowest price**, **Top rated**, **Best deal**. Rows identical for all products are greyed.
- Fresh price / stock is fetched from the API when the page opens.
- Empty state: icon, "Nothing to compare yet", *Browse products*.

---

## 5. Cart — `/cart`
File: `Pages/Cart/index.jsx`
- "Your Cart — There are N products".
- Line items: image, name, variant, price, quantity +/−, remove.
- **Cart Total** box: Subtotal, Shipping (Free), Estimate for India, Total, *Checkout*.
- Empty: "Your cart is currently empty" + *Continue Shopping*. Not logged in: prompt to log in.

## 6. Checkout — `/checkout`
File: `Pages/Checkout/index.jsx`
- **Select Delivery Address:** saved addresses (default marked), add / edit opens the address drawer. Without an address: "No address found in your account".
- **Your Order:** product lines, Subtotal, Shipping (Free), Total.
- **Payment:** Cash on Delivery → `POST /api/order/cod` → `/order/success` or `/order/failed`.

## 7. Order Success — `/order/success`
"Your order is placed!", "Thank you for shopping with us.", *View My Orders*, *Back to Home*.

## 8. Order Failed — `/order/failed`
"Your order has failed", *Back to Cart*, *Back to Home*.

---

## 9. My Account — `/my-account`
File: `Pages/MyAccount/index.jsx` · Left: `AccountSidebar` (avatar upload, links to Profile, Address, My List, Orders, Logout).
- **My Profile** form: Full Name, Email (read-only), Phone, Country → `PUT /api/user/:id`.
- "Complete your profile" hint when fields are missing.
- **Change Password:** Old, New, Confirm → `/api/user/reset-password`.
- Redirects to `/login` when logged out.

## 10. My Address — `/my-address`
List of saved addresses with *Default* badge, *View / Edit*, *Delete* (confirm dialog). Add / edit opens the address drawer. Empty: "No addresses saved yet."

## 11. My List (Wishlist) — `/my-list`
Saved products (list view) with remove. Empty: "My List is currently empty" + *Continue Shopping*.

## 12. My Orders — `/my-orders`
Data: `/api/order/my-orders`. Expandable table: Order #, Payment, Name, Phone, Address, Pincode, Total, Date, **Status** (pending / confirmed / shipped / delivered / cancelled). Expanded row: Product, Image, Variant, Price, Subtotal. Empty: "No orders yet".

---

## 13. Login — `/login`
Email, Password (show / hide), *Forgot Password* (sends OTP → `/verify`), **Login**, **Continue with Google** (Firebase), link to *Register*.

## 14. Register — `/register`
Full Name, Email, Password, **Register** (sends email OTP → `/verify`), Google sign-up, link to *Login*.

## 15. Verify — `/verify`
6-digit OTP box. Verifies email after register, or the forgot-password OTP (then goes to `/forgot-password`).

## 16. Forgot Password — `/forgot-password`
New Password + Confirm → `/api/user/reset-password` → back to login.

---

## 17. Blog List — `/blog`
File: `Pages/BlogList/index.jsx` · Card: `components/PostCard` · Helpers: `utils/blog.js` (date, read time, summary)
- **Header band** (light red → white): breadcrumb, "OUR BLOG", "Style tips, guides & stories", subtitle, **search box** (filters title / excerpt / text, `?q=`).
- **Topic pills:** All posts + every tag (most used first), `?tag=`.
- **Latest article** (first page, no filter): big card — image left, text right (title, summary, author · date · min read, *Read article*).
- **More articles:** 3-column grid of `PostCard` (image + tag badge, date · min read, title, 3-line summary, *Read article →*). 9 per page, `?page=`.
- Empty / no match: message + *Show all articles*. Newsletter strip at the bottom (dark).

## 18. Blog Post — `/blog/:id`
File: `Pages/BlogDetails/index.jsx`
- **Header band:** breadcrumb (Home › Blog › title), tags (→ `/blog?tag=`), big title, excerpt, author avatar · date · "N min read".
- Cover image (full width, max 520px high).
- **Two columns** (sidebar 340px; stacked on mobile):
  - **Article:** text split into paragraphs on blank lines (first paragraph larger with a red drop cap), extra images (2-col grid), **share box** (WhatsApp, Facebook, X, Copy link), Previous / Next article.
  - **Sidebar (sticky):** Recent articles (thumb, title, date), Topics (all tags), Newsletter box, *Shop the collection →*.
- **You may also like:** 3 related posts (same tag first), separated by a top border.
- Text is always shown as plain text (admin editor is a textarea), never as HTML.
- Loading skeleton; not found: "Article not found" + *See all articles*.

---

## 19. Seller store page — `/store/:slug`
File: `Pages/Store/index.jsx` · Data: `GET /api/vendor/store/:slug` + `POST /api/product/filters { vendor: slug }`
- Breadcrumb, **banner** (seller's: 200 / 300px; none: light grey-pink strip 140 / 180px).
- **Store head:** logo (overlaps banner; else red box with first letter), name + **Verified seller** badge (approved + GSTIN filled), tagline, stats — ⭐ rating (approved reviews of the seller's products) / "No ratings yet", "N orders delivered", products count, city, "Selling since <year>"; social icons (website / Instagram / Facebook / YouTube) on the right.
- "Sells:" category chips, description (full width).
- **4 info boxes:** Ships in N days (+ city), Return policy, Warranty & quality, Customer support (hours + phone / email only if owner ticked *Show phone & email*).
- **Products with filter sidebar** (sticky; drawer on mobile): Search in store, Category (2+ categories), Price Min–Max, Rating 4★+ / 3★+, Discount 10 / 25 / 50%+, In stock only. Chips + *Clear all*, sort (Newest / price / discount / rating), 20 per page.
- Vacation: "This store is on a break". Unknown / unapproved slug: "Store not found".
- Private data (GST, PAN, bank, full address) is never sent by the public API.
