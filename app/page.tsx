"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "next/navigation";
import CartDrawer from "@/components/CartDrawer";


import {
  getCart,
  addToCart,
  getCartCount,
  subscribeToCart,
  type CartItem,
} from "@/lib/cart";

import {
  Search,
  ShoppingCart,
  Menu,
  X,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Truck,
  Headphones,
  Zap,
  Plus,
  RotateCcw,
  ChevronDown,
  Package,
  Tv,
  Waves,
  Snowflake,
  UserRound,
  Wind,
  Clock,
  PackageCheck,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

type Product = {
  id: string;
  name: string;
  category: string;
  brand: string | null;
  sku: string | null;
  price: number;
  stock_quantity: number;
  image_url: string | null;
  is_active: boolean;
  is_featured: boolean;
  created_at?: string;
};

type Brand = {
  id: string;
  name: string;
  slug: string;
  categories: string[];
  is_active: boolean;
  logo_url: string | null;
};

type Promotion = {
  id: string;
  title: string;
  description: string | null;
  discount_label: string | null;
  image_url: string | null;
  button_text: string | null;
  button_url: string | null;
};

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=1200&q=85";

const categoryImages: Record<string, string> = {
  Televisions:
    "https://images.unsplash.com/photo-1593359677879-a4bb92f829d1?auto=format&fit=crop&w=700&q=85",
  Refrigerators:
    "https://images.unsplash.com/photo-1571175443880-49e1d25b2bc5?auto=format&fit=crop&w=700&q=85",
  "Washing Machines":
    "https://images.unsplash.com/photo-1626806787461-102c1bfaaea1?auto=format&fit=crop&w=700&q=85",
  Freezers:
    "https://images.unsplash.com/photo-1584568694244-14fbdf83bd30?auto=format&fit=crop&w=700&q=85",
  "Air Conditioners":
    "https://images.unsplash.com/photo-1631545806609-7e8c4c7c3d9b?auto=format&fit=crop&w=700&q=85",
};

const categoryIcons: Record<string, typeof Tv> = {
  Televisions: Tv,
  Refrigerators: Package,
  "Washing Machines": Waves,
  Freezers: Snowflake,
  "Air Conditioners": Wind,
};

const brandBackgrounds: Record<string, string> = {
  samsung: "from-blue-950 via-blue-800 to-blue-600",
  lg: "from-red-950 via-red-800 to-red-600",
  hisense: "from-emerald-950 via-emerald-800 to-teal-600",
  tcl: "from-orange-950 via-orange-800 to-red-600",
  sony: "from-gray-950 via-gray-800 to-gray-600",
  panasonic: "from-blue-950 via-indigo-800 to-blue-600",
  philips: "from-cyan-950 via-cyan-800 to-blue-600",
  toshiba: "from-red-950 via-red-800 to-rose-600",
  haier: "from-sky-950 via-sky-800 to-cyan-600",
  bosch: "from-gray-950 via-red-900 to-red-700",
  midea: "from-blue-950 via-blue-800 to-cyan-600",
  whirlpool: "from-indigo-950 via-blue-900 to-blue-600",
};

const formatPrice = (price: number) =>
  `₦${Number(price || 0).toLocaleString("en-NG")}`;

export default function Home() {
  const router = useRouter();
  const [supabase] = useState(() => createClient());

  const [products, setProducts] = useState<Product[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
 const [promotions, setPromotions] = useState<Promotion[]>([]);
const [secondaryPromotions, setSecondaryPromotions] = useState<Promotion[]>([]);

  const [activePromotionIndex, setActivePromotionIndex] = useState(0);
  const [previousPromotionIndex, setPreviousPromotionIndex] = useState<number | null>(null);
  const [isPromotionSliding, setIsPromotionSliding] = useState(false);
  // Lower promotion carousel
  const [activeSecondaryIndex, setActiveSecondaryIndex] = useState(0);
  const [previousSecondaryIndex, setPreviousSecondaryIndex] = useState<number | null>(null);
  const [isSecondarySliding, setIsSecondarySliding] = useState(false);

  const [productsLoading, setProductsLoading] = useState(true);
  const [productsError, setProductsError] = useState("");

  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("All Products");
  const [activeBrand, setActiveBrand] = useState("All Brands");

  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartOpen, setCartOpen] = useState(false);
  const [mobileMenu, setMobileMenu] = useState(false);

  const [isLoggedIn, setIsLoggedIn] = useState(false);

useEffect(() => {
  const supabase = createClient();

  supabase.auth.getUser().then(({ data }) => {
    setIsLoggedIn(!!data.user);
  });

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange((_event, session) => {
    setIsLoggedIn(!!session?.user);
  });

  return () => subscription.unsubscribe();
}, []);

// Promotion slide transition
const slideToPromotion = useCallback(
  (nextIndex: number) => {
    if (
      promotions.length <= 1 ||
      nextIndex === activePromotionIndex ||
      isPromotionSliding
    ) {
      return;
    }

    setPreviousPromotionIndex(activePromotionIndex);
    setActivePromotionIndex(nextIndex);
    setIsPromotionSliding(true);
  },
  [promotions.length, activePromotionIndex, isPromotionSliding]
);

// Lower promotion slide transition
const slideToSecondaryPromotion = useCallback(
  (nextIndex: number) => {
    if (
      secondaryPromotions.length <= 1 ||
      nextIndex === activeSecondaryIndex ||
      isSecondarySliding
    ) {
      return;
    }

    setPreviousSecondaryIndex(activeSecondaryIndex);
    setActiveSecondaryIndex(nextIndex);
    setIsSecondarySliding(true);
  },
  [secondaryPromotions.length, activeSecondaryIndex, isSecondarySliding]
);

// Automatic promotion slider
useEffect(() => {
  if (promotions.length <= 1) return;

  const interval = setInterval(() => {
    const nextIndex = (activePromotionIndex + 1) % promotions.length;
    slideToPromotion(nextIndex);
  }, 5000);

  return () => clearInterval(interval);
},

[promotions.length, activePromotionIndex, slideToPromotion]);

// Automatic lower promotion slider
useEffect(() => {
  if (secondaryPromotions.length <= 1) return;

  const interval = setInterval(() => {
    const nextIndex =
      (activeSecondaryIndex + 1) % secondaryPromotions.length;

    slideToSecondaryPromotion(nextIndex);
  }, 5000);

  return () => clearInterval(interval);
}, [
  secondaryPromotions.length,
  activeSecondaryIndex,
  slideToSecondaryPromotion,
]);
  // Scroll reveal animations
  useEffect(() => {
    const root = document.documentElement;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("motion-ready");
      document
        .querySelectorAll("[data-reveal]")
        .forEach((element) => element.classList.add("is-visible"));
      return;
    }

    if (!("IntersectionObserver" in window)) {
      document
        .querySelectorAll("[data-reveal]")
        .forEach((element) => element.classList.add("is-visible"));
      return;
    }

    root.classList.add("motion-ready");

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      {
        threshold: 0.12,
        rootMargin: "0px 0px -45px 0px",
      }
    );

    const observeElements = () => {
      document.querySelectorAll("[data-reveal]").forEach((element) => {
        if (!element.classList.contains("is-visible")) {
          observer.observe(element);
        }
      });
    };

    observeElements();

    const mutationObserver = new MutationObserver(observeElements);

    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      mutationObserver.disconnect();
      root.classList.remove("motion-ready");
    };
  }, []);

  // Fetch products, brands and promotions
  const fetchProducts = useCallback(async () => {
    setProductsLoading(true);
    setProductsError("");

    try {
      const [
  productsResult,
  brandsResult,
  heroPromotionsResult,
  secondaryPromotionsResult,
] = await Promise.all([
  supabase
    .from("products")
    .select(
      "id, name, category, brand, sku, price, stock_quantity, image_url, is_active, is_featured, created_at"
    )
    .eq("is_active", true)
    .order("is_featured", { ascending: false })
    .order("created_at", { ascending: false }),

  supabase
    .from("brands")
    .select("id, name, slug, categories, is_active, logo_url")
    .eq("is_active", true)
    .order("name", { ascending: true }),

  // Main hero promotions
  supabase
    .from("promotions")
    .select(
      "id, title, description, discount_label, image_url, button_text, button_url"
    )
    .eq("is_active", true)
    .eq("placement", "hero")
    .order("created_at", { ascending: false }),

  // Lower carousel promotions
  supabase
    .from("promotions")
    .select(
      "id, title, description, discount_label, image_url, button_text, button_url"
    )
    .eq("is_active", true)
    .eq("placement", "secondary")
    .order("created_at", { ascending: false }),
]);
      if (productsResult.error) throw productsResult.error;

      if (brandsResult.error) {
        console.error("Failed to fetch brands:", brandsResult.error);
        setBrands([]);
      } else {
        setBrands(brandsResult.data ?? []);
      }

      if (heroPromotionsResult.error) {
  console.error("Failed to fetch hero promotions:", heroPromotionsResult.error);
  setPromotions([]);
} else {
  setPromotions(heroPromotionsResult.data ?? []);
}

if (secondaryPromotionsResult.error) {
  console.error("Failed to fetch secondary promotions:", secondaryPromotionsResult.error);
  setSecondaryPromotions([]);
} else {
  setSecondaryPromotions(secondaryPromotionsResult.data ?? []);
}

      const formattedProducts: Product[] = (
        productsResult.data ?? []
      ).map((product) => ({
        id: String(product.id),
        name: product.name,
        category: product.category,
        brand: product.brand?.trim() || null,
        sku: product.sku ?? null,
        price: Number(product.price),
        stock_quantity: Number(product.stock_quantity ?? 0),
        image_url: product.image_url || FALLBACK_IMAGE,
        is_active: product.is_active,
        is_featured: product.is_featured,
        created_at: product.created_at,
      }));

      setProducts(formattedProducts);
    } catch (error) {
      console.error("Failed to fetch SONAMA WILLS products:", error);

      setProductsError(
        "We couldn't load our products. Please check your connection and try again."
      );
    } finally {
      setProductsLoading(false);
    }
  }, [supabase]);

  useEffect(() => {
    void fetchProducts();
  }, [fetchProducts]);

  // Synchronise cart
  useEffect(() => {
    const syncCart = () => setCart(getCart());

    syncCart();

    return subscribeToCart(syncCart);
  }, []);

  // WhatsApp product enquiry
  const orderOnWhatsApp = (product: Product) => {
    const message = `Hello, I am interested in the ${product.name}, listed at ${formatPrice(
      product.price
    )}. Please confirm availability.`;

    window.open(
      `https://wa.me/?text=${encodeURIComponent(message)}`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // Dynamic categories
  const categories = useMemo(() => {
    const uniqueCategories = [
      ...new Set(
        products
          .map((product) => product.category?.trim())
          .filter((category): category is string => Boolean(category))
      ),
    ];

    return [
      { name: "All Products", icon: Zap },
      ...uniqueCategories.map((name) => ({
        name,
        icon: categoryIcons[name] ?? PackageCheck,
      })),
    ];
  }, [products]);

  // Product filtering
  const filteredProducts = useMemo(() => {
    const query = search.trim().toLowerCase();

    return products.filter((product) => {
      const matchesCategory =
        activeCategory === "All Products" ||
        product.category === activeCategory;

      const matchesBrand =
        activeBrand === "All Brands" ||
        product.brand?.toLowerCase() === activeBrand.toLowerCase();

      const matchesSearch = `${product.name} ${product.category} ${
        product.brand ?? ""
      } ${product.sku ?? ""}`
        .toLowerCase()
        .includes(query);

      return matchesCategory && matchesBrand && matchesSearch;
    });
  }, [products, activeCategory, activeBrand, search]);

  const featuredProducts = useMemo(
    () => filteredProducts.filter((product) => product.is_featured),
    [filteredProducts]
  );

 const displayedProducts = useMemo(() => {
  const featured = filteredProducts.filter(
    (product) => product.is_featured
  );

  const others = filteredProducts.filter(
    (product) => !product.is_featured
  );

  return [...featured, ...others].slice(0, 16);
}, [filteredProducts]);

  const cartCount = getCartCount(cart);

  // Add product to cart
  const handleAddToCart = (product: Product) => {
    if (product.stock_quantity <= 0) return;
    addToCart(product);
  };

  // Category selection
  const selectCategory = (category: string) => {
    setActiveCategory(category);
    setActiveBrand("All Brands");
    setMobileMenu(false);

    document.getElementById("shop")?.scrollIntoView({
      behavior: "smooth",
    });
  };

  // Clear filters
  const clearFilters = () => {
    setSearch("");
    setActiveCategory("All Products");
    setActiveBrand("All Brands");
  };

  const activePromotion = promotions[activePromotionIndex] ?? promotions[0];

  const renderPromotionSlide = (
  promotion: Promotion,
  animationClass: string,
  onAnimationEnd?: () => void
) => (
  <div
    className={`absolute inset-0 ${animationClass}`}
    onAnimationEnd={onAnimationEnd}
  >
    <img
      src={promotion.image_url || FALLBACK_IMAGE}
      alt={promotion.title}
      className="absolute inset-0 h-full w-full object-cover"
    />

    <div className="absolute inset-0 bg-gradient-to-r from-[#0a1c32]/90 via-[#102746]/60 to-transparent" />

    <div className="relative z-10 flex min-h-[340px] max-w-3xl flex-col justify-center px-6 py-8 sm:min-h-[380px] sm:px-12 lg:min-h-[430px] lg:px-16">
      <span className="mb-6 flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-xs font-bold tracking-widest text-white backdrop-blur">
        <Zap size={15} />
        {promotion.discount_label || "SPECIAL OFFER"}
      </span>

      <h1 className="max-w-2xl text-3xl font-black leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
        {promotion.title}
      </h1>

      <p className="mt-6 max-w-lg text-sm leading-7 text-gray-200 sm:text-base">
        {promotion.description}
      </p>

      <a
        href={promotion.button_url?.trim() || "/products"}
        className="group mt-8 inline-flex w-fit items-center gap-3 rounded-md bg-[#1769e0] px-7 py-4 text-sm font-bold text-white transition hover:-translate-y-1 hover:bg-blue-500"
      >
        {promotion.button_text || "Shop Now"}
        <ArrowRight
          size={18}
          className="transition group-hover:translate-x-1"
        />
      </a>
    </div>
  </div>
);

  return (
    <main className="min-h-screen overflow-x-clip bg-white text-[#172033]">
   {/* Announcement bar */}
    <div className="relative overflow-hidden bg-[#7B1E26] px-4 py-2.5 text-center text-[11px] font-medium tracking-wide text-white sm:text-xs">
      <span className="announcement-shimmer">
        Christmas Special
        <span className="mx-2 text-[#D9B56D]">|</span>
        Celebrate the season with exclusive offers at SONAMA WILLS STORE.
      </span>
    </div>

      {/* Header */}
      <header className="sticky top-0 z-[100] border-b border-gray-100 bg-white/95 shadow-sm backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1500px] items-center gap-2 px-3 py-2 sm:gap-5 sm:px-8 sm:py-2.5 lg:px-12">
          <a
            href="/"
            className="shrink-0 transition-transform duration-300 hover:scale-[1.02]"
          >
            <img
              src="/images/logo3.png"
              alt="SONAMA WILLS - Home of All Appliances"
              className="h-12 w-auto max-w-[180px] object-contain sm:h-14 sm:max-w-[220px]"
            />
          </a>

          {/* Desktop search */}
          <form
            onSubmit={(event) => {
              event.preventDefault();
              document.getElementById("shop")?.scrollIntoView({
                behavior: "smooth",
              });
            }}
            className="hidden flex-1 items-center rounded-lg border border-gray-200 bg-gray-50 px-4 py-3 transition duration-300 focus-within:border-[#1769e0] focus-within:bg-white focus-within:shadow-md focus-within:shadow-blue-100 md:flex"
          >
            <Search size={19} className="shrink-0 text-gray-400" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search for televisions, refrigerators, washing machines..."
              aria-label="Search products"
              className="ml-3 w-full bg-transparent text-sm outline-none placeholder:text-gray-400"
            />

            <button
              type="submit"
              className="ml-3 shrink-0 rounded-md bg-[#1769e0] px-5 py-2.5 text-xs font-bold text-white transition duration-300 hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-200"
            >
              Search
            </button>
          </form>

          {/* Cart and mobile menu */}
          <div className="ml-auto flex shrink-0 items-center gap-3 md:ml-0">

            <a
  href={isLoggedIn ? "/account" : "/login"}
  className="flex h-11 items-center gap-2 rounded-lg border border-gray-200 px-3 transition duration-300 hover:border-blue-200 hover:bg-blue-50"
>
  <UserRound size={20} className="text-[#1769e0]" />

  <span className="hidden text-sm font-semibold text-gray-700 sm:inline">
    {isLoggedIn ? "My Account" : "Login"}
  </span>
</a>
            <button
              onClick={() => setCartOpen(true)}
              className="relative flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 transition duration-300 hover:-translate-y-0.5 hover:border-blue-200 hover:bg-blue-50"
              aria-label={`Shopping cart, ${cartCount} items`}
            >
              <ShoppingCart size={21} />

              {cartCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-5 min-w-5 animate-cart-pop items-center justify-center rounded-full bg-[#1769e0] px-1 text-[10px] font-bold text-white">
                  {cartCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setMobileMenu((previous) => !previous)}
              className="flex h-11 w-11 items-center justify-center rounded-lg border border-gray-200 transition hover:bg-gray-50 lg:hidden"
              aria-label="Toggle navigation"
            >
              {mobileMenu ? <X size={21} /> : <Menu size={21} />}
            </button>
          </div>
        </div>

        {/* Desktop navigation */}
        <nav className="hidden border-t border-gray-100 lg:block">
          <div className="mx-auto flex max-w-[1500px] items-center gap-8 px-12">
            <a
              href="/"
              className="nav-link-active border-b-[3px] border-[#1769e0] py-3 text-xs font-bold text-[#1769e0]"
            >
              HOME
            </a>

            <a
              href="#shop"
              className="nav-link py-4 text-xs font-bold text-gray-600"
            >
              ALL PRODUCTS
            </a>

            {categories
              .filter((category) => category.name !== "All Products")
              .slice(0, 6)
              .map((category) => (
                <button
                  key={category.name}
                  onClick={() => selectCategory(category.name)}
                  className="nav-link flex items-center gap-1 whitespace-nowrap py-4 text-xs font-bold text-gray-600"
                >
                  {category.name.toUpperCase()}
                  <ChevronDown size={13} />
                </button>
              ))}

            <a
              href="#contact"
              className="nav-link ml-auto py-4 text-xs font-bold text-gray-600"
            >
              CONTACT
            </a>
          </div>
        </nav>

        {/* Mobile menu */}
        {mobileMenu && (
          <div className="mobile-menu-panel border-t border-gray-100 bg-white px-5 py-5 lg:hidden">
            <form
              onSubmit={(event) => {
                event.preventDefault();
                setMobileMenu(false);

                document.getElementById("shop")?.scrollIntoView({
                  behavior: "smooth",
                });
              }}
              className="mb-5 flex items-center rounded-lg border border-gray-200 px-3 py-3"
            >
              <Search size={18} className="text-gray-400" />

              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search products..."
                className="ml-3 w-full bg-transparent text-sm outline-none"
              />
            </form>

            <div className="flex flex-col">
              <a
                href="/"
                onClick={() => setMobileMenu(false)}
                className="border-b border-gray-100 py-3 text-sm font-bold"
              >
                Home
              </a>

              <a
  href={isLoggedIn ? "/account" : "/login"}
  onClick={() => setMobileMenu(false)}
  className="flex items-center gap-3 border-b border-gray-100 py-3 text-sm font-bold text-gray-700"
>
  <UserRound size={18} className="text-[#1769e0]" />
  {isLoggedIn ? "My Account" : "Login / Register"}
</a>

              {categories.map((category) => {
                const Icon = category.icon;

                return (
                  <button
                    key={category.name}
                    onClick={() => selectCategory(category.name)}
                    className="flex items-center gap-3 border-b border-gray-100 py-3 text-left text-sm font-medium text-gray-600"
                  >
                    <Icon size={18} className="text-[#1769e0]" />
                    {category.name}
                  </button>
                );
              })}

              <a
                href="#contact"
                onClick={() => setMobileMenu(false)}
                className="py-3 text-sm font-bold"
              >
                Contact Us
              </a>
            </div>
          </div>
        )}
      </header>
{/* Dynamic Promotion Hero */}
<section className="mx-auto max-w-[1500px] px-4 pt-3 sm:px-8 lg:px-12 lg:pt-4">
  <div className="relative min-h-[340px] overflow-hidden rounded-xl bg-[#102746] sm:min-h-[380px] lg:min-h-[430px]">

   {/* Previous promotion slides out to the left */}
{previousPromotionIndex !== null &&
  promotions[previousPromotionIndex] &&
  renderPromotionSlide(
    promotions[previousPromotionIndex],
    "hero-slide-out-left",
    () => {
      setPreviousPromotionIndex(null);
      setIsPromotionSliding(false);
    }
  )}

{/* Active promotion slides in from the right */}
{activePromotion &&
  renderPromotionSlide(
    activePromotion,
    isPromotionSliding ? "hero-slide-in-right" : ""
  )}

    {/* Previous and next buttons */}
    {promotions.length > 1 && (
      <>
        <button
          onClick={() =>
            slideToPromotion(
              (activePromotionIndex - 1 + promotions.length) % promotions.length
            )
          }
          aria-label="Previous promotion"
          className="absolute left-4 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/20 text-white/70 opacity-50 backdrop-blur-sm transition-all duration-300 hover:border-white/30 hover:bg-black/50 hover:text-white hover:opacity-100"
        >
          <ChevronLeft size={22} />
        </button>

        <button
          onClick={() =>
            slideToPromotion(
              (activePromotionIndex + 1) % promotions.length
            )
          }
          aria-label="Next promotion"
          className="absolute right-4 top-1/2 z-20 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/20 text-white/70 opacity-50 backdrop-blur-sm transition-all duration-300 hover:border-white/30 hover:bg-black/50 hover:text-white hover:opacity-100"
        >
          <ChevronRight size={22} />
        </button>
      </>
    )}

    {/* Slide indicators */}
    {promotions.length > 1 && (
      <div className="absolute bottom-6 left-1/2 z-20 flex -translate-x-1/2 gap-2">
        {promotions.map((promotion, index) => (
          <button
            key={promotion.id}
            onClick={() => slideToPromotion(index)}
            aria-label={`Go to promotion ${index + 1}`}
            className={`h-2 rounded-full transition-all ${
              activePromotionIndex === index
                ? "w-8 bg-white"
                : "w-2 bg-white/50"
            }`}
          />
        ))}
      </div>
    )}
  </div>
</section>

      {/* Service benefits */}
      <section
        data-reveal
        className="mx-auto grid max-w-[1500px] grid-cols-2 border-b border-gray-100 px-4 py-7 sm:px-8 md:grid-cols-4 lg:px-12"
      >
        {[
          {
            icon: ShieldCheck,
            title: "Quality Products",
            text: "Carefully selected appliances",
          },
          {
            icon: Truck,
            title: "Delivery Options",
            text: "Ask about your location",
          },
          {
            icon: Headphones,
            title: "Customer Support",
            text: "We're here to assist",
          },
          {
            icon: PackageCheck,
            title: "Easy Shopping",
            text: "Simple ordering experience",
          },
        ].map((item, index) => (
          <div
            key={item.title}
            className={`benefit-item flex items-center gap-3 px-3 py-4 sm:px-5 ${
              index > 1 ? "border-t border-gray-100 md:border-t-0" : ""
            } ${
              index % 2 === 1 ? "border-l border-gray-100" : ""
            } ${index === 2 ? "md:border-l" : ""}`}
          >
            <span className="benefit-icon flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-blue-50 text-[#1769e0]">
              <item.icon size={21} />
            </span>

            <div>
              <p className="text-xs font-bold sm:text-sm">{item.title}</p>
              <p className="mt-1 text-[10px] text-gray-500 sm:text-xs">
                {item.text}
              </p>
            </div>
          </div>
        ))}
      </section>

      {/* Categories */}
      <section
        id="categories"
        className="mx-auto max-w-[1500px] scroll-mt-36 px-4 py-12 sm:px-8 lg:px-12 lg:py-16"
      >
        <div data-reveal className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1769e0]">
              Explore our collection
            </p>

            <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
              Shop by Category
            </h2>

            <p className="mt-2 text-sm text-gray-500">
              Find the right appliances for every part of your home.
            </p>
          </div>

          <button
            onClick={() => selectCategory("All Products")}
            className="hidden items-center gap-2 text-sm font-bold text-[#1769e0] transition hover:gap-3 sm:flex"
          >
            View all <ArrowRight size={16} />
          </button>
        </div>

        <div
          data-reveal
          className="reveal-stagger mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5"
        >
          {categories
            .filter((category) => category.name !== "All Products")
            .map((category) => {
              const Icon = category.icon;
              const image =
              categoryImages[category.name] ||
              products.find(
                (product) =>
                  product.category?.trim() === category.name &&
                  product.image_url &&
                  product.image_url !== FALLBACK_IMAGE
              )?.image_url ||
              FALLBACK_IMAGE;

              const count = products.filter(
                (product) => product.category === category.name
              ).length;

              return (
                <button
                  key={category.name}
                  onClick={() => selectCategory(category.name)}
                  className="category-card group overflow-hidden rounded-xl border border-gray-100 bg-white text-left transition duration-300 hover:-translate-y-2 hover:border-blue-100 hover:shadow-xl"
                >
                  <div className="relative h-32 overflow-hidden bg-gray-100 sm:h-40">
                    <img
                      src={image}
                      alt={category.name}
                      loading="lazy"
                      className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                    />

                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent transition duration-300 group-hover:from-black/50" />

                    <span className="absolute bottom-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1769e0] shadow transition duration-300 group-hover:rotate-12 group-hover:scale-110">
                      <Icon size={18} />
                    </span>
                  </div>

                  <div className="p-4">
                    <h3 className="text-sm font-bold">{category.name}</h3>

                    <p className="mt-1 text-xs text-gray-500">
                      {count} {count === 1 ? "product" : "products"}
                    </p>
                  </div>
                </button>
              );
            })}
        </div>

        {categories.length <= 1 && !productsLoading && (
          <p className="mt-6 text-sm text-gray-500">
            Product categories will appear here when products are added.
          </p>
        )}
      </section>

      {/* Shop by Brand */}
{brands.length > 0 && (
  <section className="mx-auto max-w-[1500px] px-4 pb-14 sm:px-8 lg:px-12">
    <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1769e0]">
          Trusted names
        </p>

        <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
          Shop by Brand
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Explore products from the brands available in our store.
        </p>
      </div>
    </div>

    {/* Independent Brand Rows */}
    {[0, 1].map((rowIndex) => (
      <div
        key={rowIndex}
        data-reveal
        className={`brand-scroll reveal-stagger overflow-x-auto overflow-y-hidden overscroll-x-contain pb-2 ${
          rowIndex === 0 ? "mt-8" : "mt-3"
        }`}
      >
        <div className="flex w-max gap-3">
          {brands
            .filter((_, index) => index % 2 === rowIndex)
            .map((brand) => {
              const count = products.filter(
                (product) =>
                  product.brand?.toLowerCase() === brand.name.toLowerCase()
              ).length;

              return (
                <button
                  key={brand.id}
                  onClick={() => {
                    setActiveBrand(brand.name);
                    setActiveCategory("All Products");
                    setSearch("");

                    document.getElementById("shop")?.scrollIntoView({
                      behavior: "smooth",
                    });
                  }}
                  className={`brand-card group relative flex h-48 flex-col justify-between overflow-hidden rounded-2xl bg-gradient-to-br ${
                    brandBackgrounds[brand.slug.toLowerCase()] ||
                    "from-slate-950 via-slate-800 to-slate-600"
                  } p-5 text-left shadow-md transition duration-500 hover:-translate-y-2 hover:shadow-2xl`}
                >
                  {/* Decorative elements */}
                  <div className="brand-orbit absolute -right-10 -top-10 h-40 w-40 rounded-full border border-white/10 transition duration-700 group-hover:scale-150" />

                  <div className="brand-glow absolute -bottom-16 -left-10 h-40 w-40 rounded-full bg-white/10 blur-2xl transition duration-700 group-hover:scale-150" />

                  <div className="brand-shine pointer-events-none absolute inset-0 opacity-0 transition duration-700 group-hover:opacity-100" />

                  {/* Brand logo */}
                  <div className="relative z-10 flex flex-1 items-center justify-center">
                    {brand.logo_url ? (
                      <img
                        src={brand.logo_url}
                        alt={`${brand.name} logo`}
                        loading="lazy"
                        className="max-h-20 w-full max-w-[190px] object-contain brightness-0 invert transition duration-500 group-hover:scale-110"
                      />
                    ) : (
                      <span className="text-3xl font-black tracking-tight text-white">
                        {brand.name.toUpperCase()}
                      </span>
                    )}
                  </div>

                  {/* Brand information */}
                  <div className="relative z-10 flex items-end justify-between border-t border-white/20 pt-3">
                    <div>
                      <h3 className="text-base font-extrabold text-white">
                        {brand.name}
                      </h3>

                      <p className="mt-1 text-xs text-white/70">
                        {count} {count === 1 ? "product" : "products"}
                      </p>
                    </div>

                    <span className="flex items-center gap-1 text-sm font-bold text-white transition duration-300 group-hover:translate-x-1">
                      Explore <ArrowRight size={14} />
                    </span>
                  </div>
                </button>
              );
            })}
        </div>
      </div>
    ))}
  </section>
)}

      {/* Products */}
      <section
        id="shop"
        className="scroll-mt-36 bg-[#f7f8fa] py-12 sm:py-16"
      >
        <div className="mx-auto max-w-[1500px] px-4 sm:px-8 lg:px-12">
          <div data-reveal className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1769e0]">
                Discover something new
              </p>

              <h2 className="mt-2 text-2xl font-black tracking-tight sm:text-3xl">
                {activeBrand !== "All Brands"
                  ? activeBrand
                  : activeCategory === "All Products"
                    ? "Featured Products"
                    : activeCategory}
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                Quality appliances for your home and everyday needs.
              </p>
            </div>

            <span className="rounded-full bg-blue-50 px-4 py-2 text-xs font-bold text-[#1769e0]">
              {productsLoading
                ? "Loading..."
                : `${filteredProducts.length} products`}
            </span>
          </div>

          {/* Mobile search */}
          <div className="mt-6 flex items-center gap-3 rounded-lg border border-gray-200 bg-white px-4 py-3 transition focus-within:border-[#1769e0] md:hidden">
            <Search size={18} className="text-gray-400" />

            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search appliances..."
              aria-label="Search products"
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

          {/* Category filters */}
          <div className="mt-6 flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <button
                key={category.name}
                onClick={() => {
                  setActiveCategory(category.name);
                  setActiveBrand("All Brands");
                }}
                className={`shrink-0 rounded-md px-4 py-2.5 text-xs font-bold transition duration-300 ${
                  activeCategory === category.name
                    ? "bg-[#1769e0] text-white shadow-md shadow-blue-200"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-blue-200 hover:text-[#1769e0]"
                }`}
              >
                {category.name}
              </button>
            ))}
          </div>

          {/* Brand filters */}
          {brands.length > 0 && (
            <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
              <button
                onClick={() => setActiveBrand("All Brands")}
                className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                  activeBrand === "All Brands"
                    ? "bg-[#142d4e] text-white"
                    : "border border-gray-200 bg-white text-gray-600 hover:border-blue-200"
                }`}
              >
                All Brands 
              </button>

              {brands.map((brand) => (
                <button
                  key={brand.id}
                  onClick={() => setActiveBrand(brand.name)}
                  className={`shrink-0 rounded-full px-4 py-2 text-xs font-bold transition ${
                    activeBrand === brand.name
                      ? "bg-[#142d4e] text-white"
                      : "border border-gray-200 bg-white text-gray-600 hover:border-blue-200"
                  }`}
                >
                  {brand.name}
                </button>
              ))}
            </div>
          )}

          {/* Product loading error */}
          {productsError && (
            <div className="mt-8 rounded-xl border border-red-200 bg-white px-6 py-12 text-center">
              <p className="font-bold text-gray-900">
                Unable to load products
              </p>

              <p className="mt-2 text-sm text-gray-500">{productsError}</p>

              <button
                onClick={() => void fetchProducts()}
                className="mt-5 inline-flex items-center gap-2 rounded-md bg-[#1769e0] px-5 py-3 text-sm font-bold text-white transition hover:bg-blue-700"
              >
                <RotateCcw size={16} />
                Try Again
              </button>
            </div>
          )}

          {/* Loading skeletons */}
          {productsLoading && !productsError && (
            <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-8">
              {[1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-[330px] animate-pulse rounded-xl bg-gray-200"
                />
              ))}
            </div>
          )}

          {/* Product listing */}
          {!productsLoading && !productsError && (
            <>
              <div className="mt-8 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {displayedProducts.map((product) => (
                  <article
                    key={product.id}
                    onClick={() => router.push(`/products/${product.id}`)}
                    className="product-card group cursor-pointer overflow-hidden rounded-xl border border-gray-100 bg-white transition duration-300 hover:-translate-y-2 hover:border-blue-100 hover:shadow-xl"
                  >
                    <div className="relative flex h-40 items-center justify-center overflow-hidden bg-[#f3f5f8] p-3 sm:h-56 sm:p-5">
                      <span className="absolute left-2 top-2 z-10 rounded-sm bg-white px-2 py-1 text-[8px] font-black tracking-wide text-[#1769e0] shadow-sm sm:left-3 sm:top-3 sm:text-[9px]">
                        {product.is_featured
                          ? "FEATURED"
                          : product.stock_quantity > 0
                            ? "AVAILABLE"
                            : "OUT OF STOCK"}
                      </span>

                      <img
                        src={product.image_url || FALLBACK_IMAGE}
                        alt={product.name}
                        loading="lazy"
                        className="h-full w-full object-contain transition duration-700 group-hover:scale-110"
                      />

                      <button
                        onClick={(event) => {
                          event.stopPropagation();
                          handleAddToCart(product);
                        }}
                        disabled={product.stock_quantity <= 0}
                        aria-label={`Add ${product.name} to cart`}
                        className="absolute bottom-2 right-2 flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#1769e0] shadow-md transition duration-300 hover:scale-110 hover:bg-[#1769e0] hover:text-white disabled:cursor-not-allowed disabled:opacity-50 sm:bottom-3 sm:right-3 sm:h-10 sm:w-10"
                      >
                        <Plus size={19} />
                      </button>
                    </div>

                    <div className="p-3 sm:p-4">
                      <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400 sm:text-[10px]">
                        {product.category}
                      </p>

                      {product.brand && (
                        <p className="mt-1 text-[10px] font-bold uppercase tracking-wider text-[#1769e0]">
                          {product.brand}
                        </p>
                      )}

                      <h3 className="mt-2 line-clamp-2 min-h-10 text-xs font-bold leading-5 text-gray-900 sm:text-sm">
                        {product.name}
                      </h3>

                      <p className="mt-3 text-sm font-black text-[#142d4e] sm:text-lg">
                        {formatPrice(product.price)}
                      </p>

                      <p
                        className={`mt-1 text-[10px] sm:text-xs ${
                          product.stock_quantity > 0
                            ? "text-green-600"
                            : "text-red-500"
                        }`}
                      >
                        {product.stock_quantity > 0
                          ? "In stock"
                          : "Currently unavailable"}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {/* No matching products */}
              {filteredProducts.length === 0 && (
                <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white py-16 text-center">
                  <Search className="mx-auto text-gray-400" size={32} />

                  <p className="mt-4 font-bold">
                    {products.length === 0
                      ? "No products available yet"
                      : "No matching products"}
                  </p>

                  <p className="mt-2 text-sm text-gray-500">
                    Try another search or category.
                  </p>

                  <button
                    onClick={clearFilters}
                    className="mt-4 text-sm font-bold text-[#1769e0] transition hover:underline"
                  >
                    Clear filters
                  </button>
                </div>
              )}

              {/* View all products */}
              {filteredProducts.length > 0 && (
  <div className="mt-10 flex justify-center">
    <button
      onClick={() => router.push("/products")}
      className="group inline-flex items-center gap-3 rounded-md bg-[#1769e0] px-8 py-4 text-sm font-bold text-white transition duration-300 hover:-translate-y-1 hover:bg-blue-700 hover:shadow-lg"
    >
      See All Products
      <ArrowRight
        size={18}
        className="transition group-hover:translate-x-1"
      />
    </button>
  </div>
)}
            </>
          )}
        </div>
      </section>

     {/* Secondary Promotion Carousel */}
{secondaryPromotions.length > 0 && (
  <section className="mx-auto max-w-[1500px] px-4 py-12 sm:px-8 lg:px-12 lg:py-16">
    <div data-reveal className="mb-7 flex items-end justify-between gap-4">
      <div>
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-[#1769e0]">
          Exclusive store offers
        </p>

        <h2 className="mt-2 text-2xl font-black tracking-tight text-[#142d4e] sm:text-3xl">
          Offers Worth Exploring.
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Discover more deals and special offers from our store.
        </p>
      </div>

      {secondaryPromotions.length > 1 && (
        <div className="flex shrink-0 gap-2">
          <button
            onClick={() =>
              slideToSecondaryPromotion(
                (activeSecondaryIndex - 1 + secondaryPromotions.length) %
                  secondaryPromotions.length
              )
            }
            disabled={isSecondarySliding}
            aria-label="Previous offer"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-[#142d4e] transition hover:border-[#1769e0] hover:bg-blue-50 disabled:opacity-50"
          >
            <ChevronLeft size={20} />
          </button>

          <button
            onClick={() =>
              slideToSecondaryPromotion(
                (activeSecondaryIndex + 1) % secondaryPromotions.length
              )
            }
            disabled={isSecondarySliding}
            aria-label="Next offer"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 text-[#142d4e] transition hover:border-[#1769e0] hover:bg-blue-50 disabled:opacity-50"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      )}
    </div>

    <div className="relative min-h-[280px] overflow-hidden rounded-2xl bg-[#102746] shadow-xl sm:min-h-[320px]">

      {/* Previous slide */}
      {previousSecondaryIndex !== null &&
        secondaryPromotions[previousSecondaryIndex] && (
          <div
            className="absolute inset-0 hero-slide-out-left"
            onAnimationEnd={() => {
              setPreviousSecondaryIndex(null);
              setIsSecondarySliding(false);
            }}
          >
            <img
              src={
                secondaryPromotions[previousSecondaryIndex].image_url ||
                FALLBACK_IMAGE
              }
              alt={secondaryPromotions[previousSecondaryIndex].title}
              className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
          </div>
        )}

      {/* Active slide */}
      {secondaryPromotions[activeSecondaryIndex] && (
        <div
          key={secondaryPromotions[activeSecondaryIndex].id}
          className={`absolute inset-0 ${
            isSecondarySliding ? "hero-slide-in-right" : ""
          }`}
        >
          {(() => {
            const promotion = secondaryPromotions[activeSecondaryIndex];
            const destination = promotion.button_url?.trim() || "/products";
            const isExternal = /^https?:\/\//i.test(destination);

            return (
              <>
                <img
                  src={promotion.image_url || FALLBACK_IMAGE}
                  alt={promotion.title}
                  className="absolute inset-0 h-full w-full object-cover"
                />

                <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />

                <div className="relative z-10 flex min-h-[280px] max-w-2xl flex-col items-start justify-center px-6 py-8 sm:min-h-[320px] sm:px-12">
                  {promotion.discount_label && (
                    <span className="rounded-full border border-white/30 bg-white/15 px-4 py-2 text-[10px] font-bold uppercase tracking-widest text-white backdrop-blur">
                      {promotion.discount_label}
                    </span>
                  )}

                  <h3 className="mt-5 max-w-xl text-2xl font-black leading-tight text-white sm:text-3xl lg:text-4xl">
                    {promotion.title}
                  </h3>

                  {promotion.description && (
                    <p className="mt-3 max-w-md text-xs leading-6 text-gray-200 sm:text-sm">
                      {promotion.description}
                    </p>
                  )}

                  <a
                    href={destination}
                    target={isExternal ? "_blank" : undefined}
                    rel={isExternal ? "noopener noreferrer" : undefined}
                    className="mt-5 inline-flex items-center gap-3 rounded-md bg-white px-5 py-3 text-xs font-bold text-[#142d4e] transition hover:-translate-y-1 hover:bg-[#1769e0] hover:text-white sm:text-sm"
                  >
                    {promotion.button_text || "Shop Now"}
                    <ArrowUpRight size={17} />
                  </a>
                </div>
              </>
            );
          })()}
        </div>
      )}

      {/* Slide indicators */}
      {secondaryPromotions.length > 1 && (
        <div className="absolute bottom-4 right-5 z-20 flex items-center gap-2">
          {secondaryPromotions.map((promotion, index) => (
            <button
              key={promotion.id}
              onClick={() => slideToSecondaryPromotion(index)}
              disabled={isSecondarySliding}
              aria-label={`Go to offer ${index + 1}`}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeSecondaryIndex === index
                  ? "w-8 bg-white"
                  : "w-2 bg-white/50"
              }`}
            />
          ))}
        </div>
      )}
    </div>
  </section>
)}
      {/* Why choose us */}
      <section
        id="why-us"
        className="border-y border-gray-100 bg-[#f8f9fb] py-14 sm:py-16"
      >
        <div className="mx-auto max-w-[1500px] px-4 sm:px-8 lg:px-12">
          <div data-reveal className="mx-auto max-w-xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#1769e0]">
              The SONAMA experience
            </p>

            <h2 className="mt-3 text-2xl font-black sm:text-3xl">
              Shopping Made Simpler
            </h2>

            <p className="mt-3 text-sm leading-7 text-gray-500">
              We want finding the right home appliance to be a straightforward
              and convenient experience.
            </p>
          </div>

          <div
            data-reveal
            className="reveal-stagger mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4"
          >
            {[
              {
                icon: ShieldCheck,
                title: "Quality-focused",
                text: "Explore carefully selected electronics and home appliances.",
              },
              {
                icon: Truck,
                title: "Delivery information",
                text: "Contact our team to discuss delivery options for your location.",
              },
              {
                icon: Headphones,
                title: "Helpful support",
                text: "Get assistance when you need information about a product.",
              },
              {
                icon: Clock,
                title: "Convenient shopping",
                text: "Browse products and place your orders from wherever you are.",
              },
            ].map((item) => (
              <div
                key={item.title}
                className="why-card rounded-xl border border-gray-100 bg-white p-6 transition duration-300 hover:-translate-y-2 hover:border-blue-100 hover:shadow-xl"
              >
                <span className="why-icon flex h-12 w-12 items-center justify-center rounded-lg bg-blue-50 text-[#1769e0] transition duration-300">
                  <item.icon size={23} />
                </span>

                <h3 className="mt-5 text-sm font-bold">{item.title}</h3>

                <p className="mt-2 text-xs leading-6 text-gray-500">
                  {item.text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>


{/* Footer */}
<footer id="contact" className="scroll-mt-24 bg-[#0d1d32] text-white">
  <div className="mx-auto grid max-w-[1500px] gap-10 px-5 py-14 sm:px-8 md:grid-cols-2 lg:grid-cols-4 lg:px-12 lg:py-16">

    {/* Brand */}
    <div>
      <a
        href="/"
        className="shrink-0 transition-transform duration-300 hover:scale-[1.02]"
      >
        <img
          src="/images/logo3.png"
          alt="SONAMA WILLS - Home of All Appliances"
          className="h-12 w-auto max-w-[155px] object-contain sm:h-14 sm:max-w-[210px]"
        />
      </a>

      <p className="mt-5 max-w-xs text-sm leading-7 text-gray-400">
        Your destination for electronics and home appliances.
        Explore quality products for a more comfortable home.
      </p>
    </div>

    {/* Quick Links */}
    <div>
      <h3 className="font-bold">Quick Links</h3>

      <div className="mt-5 flex flex-col gap-3 text-sm text-gray-400">
        <a href="/" className="footer-link">Home</a>
        <a href="/products" className="footer-link">All Products</a>
        <a href="/#categories" className="footer-link">Categories</a>
        <a href="/#why-us" className="footer-link">Why Choose Us</a>
      </div>
    </div>

    {/* Customer Care */}
    <div>
      <h3 className="font-bold">Customer Care</h3>

      <div className="mt-5 flex flex-col gap-3 text-sm text-gray-400">
        <a href="/contact" className="footer-link">
          Contact Support
        </a>

        <a href="/track-order" className="footer-link">
          Track Your Order
        </a>

        <a href="/shipping-policy" className="footer-link">
          Shipping & Delivery
        </a>

        <a href="/returns-refunds" className="footer-link">
          Returns & Refunds
        </a>
      </div>
    </div>

    {/* Contact Information */}
    <div>
      <h3 className="font-bold">Need Assistance?</h3>

      <p className="mt-4 text-sm leading-7 text-gray-400">
        Our team is available to assist with product enquiries,
        orders and customer support.
      </p>

      <div className="mt-5 flex flex-col gap-3 text-sm text-gray-400">

        <a
          href="mailto:support@sonamawillsstore.com"
          className="footer-link"
        >
          support@sonamawillsstore.com
        </a>

        <a
          href="mailto:contact@sonamawillsstore.com"
          className="footer-link"
        >
          contact@sonamawillsstore.com
        </a>

        

        

      </div>

      
    </div>

  </div>

  {/* Policies and Copyright */}
  <div className="border-t border-white/10">
    <div className="mx-auto flex max-w-[1500px] flex-col justify-between gap-5 px-5 py-6 text-xs text-gray-500 sm:px-8 md:flex-row md:items-center lg:px-12">

      <p>© 2026 SONAMA WILLS STORE. All rights reserved.</p>

      <div className="flex flex-wrap gap-x-5 gap-y-3">
        <a href="/privacy-policy" className="footer-link">
          Privacy Policy
        </a>

        <a href="/terms" className="footer-link">
          Terms & Conditions
        </a>
      </div>

    </div>
  </div>
</footer>

{/* Floating WhatsApp Button */}
<a
  href="https://wa.me/2348068407634?text=Hello%20SONAMA%20WILLS%20STORE%2C%20I%20need%20assistance."
  target="_blank"
  rel="noopener noreferrer"
  aria-label="Chat with SONAMA WILLS on WhatsApp"
  className="fixed bottom-6 right-5 z-[120] flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-xl shadow-green-900/20 transition-all duration-300 hover:scale-110 hover:bg-[#20BA5A] sm:bottom-8 sm:right-8 sm:h-16 sm:w-16"
>
  <svg
    viewBox="0 0 32 32"
    fill="currentColor"
    className="h-8 w-8 sm:h-9 sm:w-9"
    aria-hidden="true"
  >
    <path d="M16.02 3C8.85 3 3.02 8.82 3.02 15.99c0 2.29.6 4.53 1.74 6.5L3 29l6.67-1.75a13 13 0 0 0 6.35 1.65h.01c7.17 0 13-5.83 13-13S23.2 3 16.02 3zm0 23.72h-.01a10.7 10.7 0 0 1-5.45-1.49l-.39-.23-3.96 1.04 1.06-3.86-.25-.4a10.7 10.7 0 1 1 9 4.94zm5.88-8.02c-.32-.16-1.9-.94-2.19-1.05-.29-.1-.5-.16-.7.16-.21.31-.8 1.05-.98 1.26-.18.21-.36.23-.68.08-.32-.16-1.34-.49-2.55-1.57-.94-.84-1.57-1.88-1.75-2.2-.18-.31-.02-.48.14-.64.14-.14.32-.36.48-.53.16-.18.21-.31.32-.52.1-.21.05-.4-.03-.56-.08-.16-.7-1.69-.96-2.31-.25-.6-.5-.52-.7-.53h-.6c-.21 0-.55.08-.84.4-.29.31-1.1 1.08-1.1 2.63 0 1.55 1.13 3.05 1.28 3.26.16.21 2.23 3.4 5.4 4.77.76.33 1.35.53 1.81.68.76.24 1.45.2 2 .12.61-.09 1.9-.78 2.17-1.53.27-.76.27-1.4.19-1.54-.08-.14-.29-.22-.61-.38z" />
  </svg>
</a>

      {/* Cart drawer */}
      <CartDrawer
        isOpen={cartOpen}
        onClose={() => setCartOpen(false)}
      />

      {/* Animation styles */}
      <style jsx global>{`
        /* Scroll reveal */
        .motion-ready [data-reveal] {
          opacity: 0;
          transform: translateY(35px);
          transition:
            opacity 800ms cubic-bezier(0.22, 1, 0.36, 1),
            transform 800ms cubic-bezier(0.22, 1, 0.36, 1);
        }

        .motion-ready [data-reveal].is-visible {
          opacity: 1;
          transform: translateY(0);
        }

        /* Staggered children */
        .reveal-stagger > * {
          transition-delay: 0ms;
        }

        .reveal-stagger.is-visible > *:nth-child(1) {
          transition-delay: 80ms;
        }

        .reveal-stagger.is-visible > *:nth-child(2) {
          transition-delay: 150ms;
        }

        .reveal-stagger.is-visible > *:nth-child(3) {
          transition-delay: 220ms;
        }

        .reveal-stagger.is-visible > *:nth-child(4) {
          transition-delay: 290ms;
        }

        .reveal-stagger.is-visible > *:nth-child(5) {
          transition-delay: 360ms;
        }

        .reveal-stagger.is-visible > *:nth-child(6) {
          transition-delay: 430ms;
        }

        /* Hero image movement */
        .hero-image {
          animation: hero-image-zoom 18s ease-in-out infinite alternate;
          transform-origin: center;
        }

        @keyframes hero-image-zoom {
          from {
            transform: scale(1);
          }

          to {
            transform: scale(1.09);
          }
        }

        /* Hero text entrance */
        .hero-content {
          opacity: 0;
          animation: hero-content-enter 900ms cubic-bezier(0.22, 1, 0.36, 1)
            forwards;
        }

        .hero-delay-1 {
          animation-delay: 150ms;
        }

        .hero-delay-2 {
          animation-delay: 300ms;
        }

        .hero-delay-3 {
          animation-delay: 450ms;
        }

        .hero-delay-4 {
          animation-delay: 600ms;
        }

        @keyframes hero-content-enter {
          from {
            opacity: 0;
            transform: translateY(28px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .hero-floating {
          animation: floating-card 5s ease-in-out infinite;
        }

        @keyframes floating-card {
          0%,
          100% {
            transform: translateY(0);
          }

          50% {
            transform: translateY(-12px);
          }
        }

        .hero-glow {
          animation: glow-pulse 7s ease-in-out infinite alternate;
        }

        @keyframes glow-pulse {
          from {
            opacity: 0.4;
            transform: scale(0.9);
          }

          to {
            opacity: 0.8;
            transform: scale(1.15);
          }
        }

        .hero-slide-in-right {
  animation: heroSlideInRight 750ms cubic-bezier(0.22, 1, 0.36, 1) both;
  z-index: 2;
}

.hero-slide-out-left {
  animation: heroSlideOutLeft 750ms cubic-bezier(0.22, 1, 0.36, 1) both;
  z-index: 1;
}

@keyframes heroSlideInRight {
  from {
    transform: translateX(100%);
  }
  to {
    transform: translateX(0);
  }
}

@keyframes heroSlideOutLeft {
  from {
    transform: translateX(0);
  }
  to {
    transform: translateX(-100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .hero-slide-in-right,
  .hero-slide-out-left {
    animation-duration: 1ms;
  }
}

        /* Announcement shimmer */
        .announcement-shimmer {
          display: inline-block;
          animation: announcement-appear 1s ease-out both;
        }

        @keyframes announcement-appear {
          from {
            opacity: 0;
            transform: translateY(8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Header navigation */
        .nav-link {
          position: relative;
          transition: color 250ms ease;
        }

        .nav-link::after {
          position: absolute;
          right: 0;
          bottom: 0;
          left: 0;
          height: 2px;
          background: #1769e0;
          content: "";
          transform: scaleX(0);
          transform-origin: left;
          transition: transform 250ms ease;
        }

        .nav-link:hover {
          color: #1769e0;
        }

        .nav-link:hover::after {
          transform: scaleX(1);
        }

        .nav-link-active::after {
          display: none;
        }

        /* Mobile menu */
        .mobile-menu-panel {
          animation: mobile-menu-enter 250ms ease-out both;
          transform-origin: top;
        }

        @keyframes mobile-menu-enter {
          from {
            opacity: 0;
            transform: translateY(-8px);
          }

          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        /* Benefit icons */
        .benefit-icon {
          transition:
            transform 350ms ease,
            background 350ms ease;
        }

        .benefit-item:hover .benefit-icon {
          transform: rotate(-8deg) scale(1.1);
          background: #dbeafe;
        }

        /* Brand cards */
        .brand-orbit {
          transform: rotate(0deg);
        }

        .brand-card:hover .brand-orbit {
          transform: rotate(25deg) scale(1.2);
        }

        .brand-shine {
          background: linear-gradient(
            115deg,
            transparent 25%,
            rgba(255, 255, 255, 0.12) 45%,
            transparent 65%
          );
          transform: translateX(-100%);
        }

        .brand-card:hover .brand-shine {
          opacity: 1;
          transform: translateX(100%);
          transition:
            transform 900ms ease,
            opacity 300ms ease;
        }

        /* Product and category cards */
        .product-card,
        .category-card,
        .why-card {
          will-change: transform;
        }

        .product-card img,
        .category-card img {
          backface-visibility: hidden;
        }

        /* Promotion cards */
        .promotion-card {
          isolation: isolate;
        }

        .promotion-card .promotion-image {
          z-index: -2;
        }

        .promotion-orbit {
          z-index: -1;
        }

        /* Why us cards */
        .why-card:hover .why-icon {
          transform: rotate(-8deg) scale(1.1);
          background: #dbeafe;
        }

        /* Footer links */
        .footer-link {
          width: fit-content;
          transition:
            color 200ms ease,
            transform 200ms ease;
        }

        .footer-link:hover {
          color: white;
          transform: translateX(4px);
        }

        /* Cart count */
        @keyframes cart-pop {
          0% {
            transform: scale(0.5);
          }

          65% {
            transform: scale(1.2);
          }

          100% {
            transform: scale(1);
          }
        }

        .animate-cart-pop {
          animation: cart-pop 300ms ease-out;
        }

        /* Mobile brand horizontal scrolling */
.brand-scroll {
  scrollbar-width: none;
  -ms-overflow-style: none;
  -webkit-overflow-scrolling: touch;
}

.brand-scroll::-webkit-scrollbar {
  display: none;
}

/* Four-column brand layout on mobile */
.brand-scroll .brand-card {
  width: 155px;
  height: 170px;
}

/* Larger screens */
@media (min-width: 640px) {
  .brand-scroll .brand-card {
    width: 190px;
    height: 190px;
  }
}

        /* Accessibility */
        @media (prefers-reduced-motion: reduce) {
          *,
          *::before,
          *::after {
            scroll-behavior: auto !important;
            animation-duration: 0.01ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.01ms !important;
          }

          .motion-ready [data-reveal] {
            opacity: 1;
            transform: none;
          }
        }
      `}</style>
    </main>
  );
}