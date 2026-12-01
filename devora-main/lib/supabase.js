import { createClient } from "@supabase/supabase-js";
import { DEFAULT_PRODUCTS, DEFAULT_CATEGORIES } from "./initialData";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("your-supabase-project")
);

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey)
  : null;

// Local storage key for fallback persistent mock state
const LOCAL_STORAGE_PRODUCTS_KEY = "devora_mock_products_v1";
const LOCAL_STORAGE_CATEGORIES_KEY = "devora_mock_categories_v1";
const LOCAL_STORAGE_ORDERS_KEY = "devora_mock_orders_v1";

function getLocalProducts() {
  if (typeof window === "undefined") return DEFAULT_PRODUCTS;
  const stored = localStorage.getItem(LOCAL_STORAGE_PRODUCTS_KEY);
  if (!stored) {
    localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(DEFAULT_PRODUCTS));
    return DEFAULT_PRODUCTS;
  }
  return JSON.parse(stored);
}

function saveLocalProducts(products) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_PRODUCTS_KEY, JSON.stringify(products));
  }
}

function getLocalCategories() {
  if (typeof window === "undefined") return DEFAULT_CATEGORIES;
  const stored = localStorage.getItem(LOCAL_STORAGE_CATEGORIES_KEY);
  if (!stored) {
    localStorage.setItem(LOCAL_STORAGE_CATEGORIES_KEY, JSON.stringify(DEFAULT_CATEGORIES));
    return DEFAULT_CATEGORIES;
  }
  return JSON.parse(stored);
}

function saveLocalCategories(categories) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_CATEGORIES_KEY, JSON.stringify(categories));
  }
}

function getLocalOrders() {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(LOCAL_STORAGE_ORDERS_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveLocalOrders(orders) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_ORDERS_KEY, JSON.stringify(orders));
  }
}

// ================= PRODUCT OPERATIONS =================
export async function getProducts() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn("Supabase getProducts fallback to local:", err);
    }
  }
  return getLocalProducts();
}

export async function getProductById(id) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .eq("id", id)
        .single();
      if (!error && data) return data;
    } catch (err) {
      console.warn("Supabase getProductById fallback to local:", err);
    }
  }
  const products = getLocalProducts();
  return products.find((p) => String(p.id) === String(id)) || null;
}

export async function addProduct(product) {
  const localId = `prod-${Date.now()}`;
  const newProduct = {
    ...product,
    id: localId,
    rating: product.rating || 4.8,
    is_featured: Boolean(product.is_featured),
    is_active: product.is_active !== undefined ? Boolean(product.is_active) : true,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { id, ...supabasePayload } = newProduct;
      const { data, error } = await supabase
        .from("products")
        .insert([supabasePayload])
        .select();
      if (!error && data && data.length > 0) {
        const saved = data[0];
        const products = getLocalProducts();
        saveLocalProducts([saved, ...products.filter(p => p.id !== saved.id)]);
        return saved;
      }
      if (error) {
        console.warn("Supabase addProduct error, using local fallback:", error);
      }
    } catch (err) {
      console.warn("Supabase addProduct failed, falling back to local:", err);
    }
  }

  const products = getLocalProducts();
  const updated = [newProduct, ...products.filter(p => p.id !== newProduct.id)];
  saveLocalProducts(updated);
  return newProduct;
}

export async function updateProduct(id, productData) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("products")
        .update(productData)
        .eq("id", id)
        .select();
      if (!error && data && data.length > 0) {
        const updatedProd = data[0];
        const products = getLocalProducts();
        const index = products.findIndex((p) => String(p.id) === String(id));
        if (index !== -1) {
          products[index] = { ...products[index], ...updatedProd };
          saveLocalProducts(products);
        }
        return updatedProd;
      }
      if (error) {
        console.warn("Supabase updateProduct error, using local fallback:", error);
      }
    } catch (err) {
      console.warn("Supabase updateProduct failed, using local fallback:", err);
    }
  }

  const products = getLocalProducts();
  const index = products.findIndex((p) => String(p.id) === String(id));
  if (index !== -1) {
    products[index] = { ...products[index], ...productData };
    saveLocalProducts(products);
    return products[index];
  }
  return { id, ...productData };
}

export async function deleteProduct(id) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from("products").delete().eq("id", id);
      if (error) console.warn("Supabase deleteProduct error:", error);
    } catch (err) {
      console.warn("Supabase deleteProduct failed:", err);
    }
  }
  const products = getLocalProducts();
  const filtered = products.filter((p) => String(p.id) !== String(id));
  saveLocalProducts(filtered);
}

// ================= CATEGORY OPERATIONS =================
export async function getCategories() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("categories")
        .select("*")
        .order("name", { ascending: true });
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn("Supabase getCategories fallback to local:", err);
    }
  }
  return getLocalCategories();
}

export async function addCategory(category) {
  const localId = `cat-${Date.now()}`;
  const newCategory = {
    ...category,
    id: localId,
    slug: category.slug || category.name.toLowerCase().replace(/\s+/g, "-"),
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { id, ...supabasePayload } = newCategory;
      const { data, error } = await supabase
        .from("categories")
        .insert([supabasePayload])
        .select();
      if (!error && data && data.length > 0) {
        const saved = data[0];
        const categories = getLocalCategories();
        saveLocalCategories([...categories.filter(c => c.id !== saved.id), saved]);
        return saved;
      }
      if (error) console.warn("Supabase addCategory error:", error);
    } catch (err) {
      console.warn("Supabase addCategory failed:", err);
    }
  }

  const categories = getLocalCategories();
  const updated = [...categories.filter(c => c.id !== newCategory.id), newCategory];
  saveLocalCategories(updated);
  return newCategory;
}

export async function deleteCategory(id) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from("categories").delete().eq("id", id);
      if (error) console.warn("Supabase deleteCategory error:", error);
    } catch (err) {
      console.warn("Supabase deleteCategory failed:", err);
    }
  }
  const categories = getLocalCategories();
  const filtered = categories.filter((c) => String(c.id) !== String(id));
  saveLocalCategories(filtered);
}

export async function updateCategory(id, categoryData) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("categories")
        .update(categoryData)
        .eq("id", id)
        .select();
      if (!error && data && data.length > 0) {
        const updatedCat = data[0];
        const categories = getLocalCategories();
        const index = categories.findIndex((c) => String(c.id) === String(id));
        if (index !== -1) {
          categories[index] = { ...categories[index], ...updatedCat };
          saveLocalCategories(categories);
        }
        return updatedCat;
      }
      if (error) console.warn("Supabase updateCategory error:", error);
    } catch (err) {
      console.warn("Supabase updateCategory failed:", err);
    }
  }

  const categories = getLocalCategories();
  const index = categories.findIndex((c) => String(c.id) === String(id));
  if (index !== -1) {
    categories[index] = { ...categories[index], ...categoryData };
    saveLocalCategories(categories);
    return categories[index];
  }
  return { id, ...categoryData };
}

// ================= ORDER OPERATIONS =================
export async function createOrder(orderData, cartItems) {
  const localId = `ord-${Date.now()}`;
  const orderObj = {
    customer_name: orderData.name,
    customer_phone: orderData.phone,
    customer_email: orderData.email || "",
    address: orderData.address,
    city: orderData.city,
    state: orderData.state,
    pincode: orderData.pincode,
    total_amount: orderData.totalAmount,
    status: "Order Placed",
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { data: orderResult, error: orderError } = await supabase
        .from("orders")
        .insert([{ id: localId, ...orderObj }])
        .select();

      if (!orderError && orderResult && orderResult.length > 0) {
        const createdOrder = orderResult[0];
        const orderItems = cartItems.map((item) => ({
          order_id: createdOrder.id,
          product_id: String(item.id).startsWith("prod-") ? null : item.id,
          product_name: item.name,
          quantity: item.quantity,
          price: item.price,
        }));
        await supabase.from("order_items").insert(orderItems);

        const localOrder = { ...createdOrder, items: cartItems };
        const existingOrders = getLocalOrders();
        saveLocalOrders([localOrder, ...existingOrders.filter(o => o.id !== localOrder.id)]);
        return createdOrder;
      }
      if (orderError) console.warn("Supabase createOrder error:", orderError);
    } catch (err) {
      console.warn("Supabase createOrder failed:", err);
    }
  }

  const localOrder = {
    id: localId,
    ...orderObj,
    items: cartItems,
  };
  const existingOrders = getLocalOrders();
  saveLocalOrders([localOrder, ...existingOrders]);
  return localOrder;
}

export async function getOrders() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*, order_items(*)")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn("Supabase getOrders fallback to local:", err);
    }
  }
  return getLocalOrders();
}

export async function updateOrderStatus(orderId, newStatus) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("orders")
        .update({ status: newStatus })
        .eq("id", orderId)
        .select();
      if (!error && data && data.length > 0) {
        const orders = getLocalOrders();
        const index = orders.findIndex((o) => String(o.id) === String(orderId));
        if (index !== -1) {
          orders[index].status = newStatus;
          saveLocalOrders(orders);
        }
        return data[0];
      }
      if (error) console.warn("Supabase updateOrderStatus error:", error);
    } catch (err) {
      console.warn("Supabase updateOrderStatus failed:", err);
    }
  }

  const orders = getLocalOrders();
  const index = orders.findIndex((o) => String(o.id) === String(orderId));
  if (index !== -1) {
    orders[index].status = newStatus;
    saveLocalOrders(orders);
    return orders[index];
  }
  return { id: orderId, status: newStatus };
}

export async function updateOrder(id, orderData) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("orders")
        .update(orderData)
        .eq("id", id)
        .select();
      if (!error && data && data.length > 0) {
        const updatedOrd = data[0];
        const orders = getLocalOrders();
        const index = orders.findIndex((o) => String(o.id) === String(id));
        if (index !== -1) {
          orders[index] = { ...orders[index], ...updatedOrd };
          saveLocalOrders(orders);
        }
        return updatedOrd;
      }
      if (error) console.warn("Supabase updateOrder error:", error);
    } catch (err) {
      console.warn("Supabase updateOrder failed:", err);
    }
  }

  const orders = getLocalOrders();
  const index = orders.findIndex((o) => String(o.id) === String(id));
  if (index !== -1) {
    orders[index] = { ...orders[index], ...orderData };
    saveLocalOrders(orders);
    return orders[index];
  }
  return { id, ...orderData };
}

// ================= OFFERS & ADS =================
const LOCAL_STORAGE_OFFERS_KEY = "devora_mock_offers_v1";

function getLocalOffers() {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(LOCAL_STORAGE_OFFERS_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveLocalOffers(offers) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_OFFERS_KEY, JSON.stringify(offers));
  }
}

export async function getOffers() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("offers")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data) return data;
      if (error) console.warn("Supabase getOffers error, using local storage:", error.message || error);
    } catch (err) {
      console.warn("Supabase getOffers exception, using local storage:", err);
    }
  }
  return getLocalOffers();
}

export async function addOffer(offerData) {
  const localId = `off-${Date.now()}`;
  const newOffer = {
    ...offerData,
    id: localId,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { id, ...supabasePayload } = newOffer;
      const { data, error } = await supabase
        .from("offers")
        .insert([supabasePayload])
        .select();
      if (!error && data && data.length > 0) {
        const saved = data[0];
        const offers = getLocalOffers();
        saveLocalOffers([saved, ...offers.filter(o => o.id !== saved.id)]);
        return saved;
      }
      if (error) {
        console.warn("Supabase addOffer error, falling back locally:", error.message || error);
      }
    } catch (err) {
      console.warn("Supabase addOffer exception, falling back locally:", err);
    }
  }
  
  // Safe local persistence fallback
  const offers = getLocalOffers();
  const updated = [newOffer, ...offers.filter(o => o.id !== newOffer.id)];
  saveLocalOffers(updated);
  return newOffer;
}

export async function deleteOffer(id) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { error } = await supabase.from("offers").delete().eq("id", id);
      if (error) console.warn("Supabase deleteOffer error:", error.message || error);
    } catch (err) {
      console.warn("Supabase deleteOffer exception:", err);
    }
  }
  const offers = getLocalOffers();
  const filtered = offers.filter((o) => String(o.id) !== String(id));
  saveLocalOffers(filtered);
}

export async function updateOffer(id, offerData) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("offers")
        .update(offerData)
        .eq("id", id)
        .select();
      if (!error && data && data.length > 0) {
        const updatedOff = data[0];
        const offers = getLocalOffers();
        const index = offers.findIndex((o) => String(o.id) === String(id));
        if (index !== -1) {
          offers[index] = { ...offers[index], ...updatedOff };
          saveLocalOffers(offers);
        }
        return updatedOff;
      }
      if (error) console.warn("Supabase updateOffer error:", error.message || error);
    } catch (err) {
      console.warn("Supabase updateOffer exception:", err);
    }
  }

  const offers = getLocalOffers();
  const index = offers.findIndex((o) => String(o.id) === String(id));
  if (index !== -1) {
    offers[index] = { ...offers[index], ...offerData };
    saveLocalOffers(offers);
    return offers[index];
  }
  return { id, ...offerData };
}

// ================= CONTACT SETTINGS =================
const LOCAL_STORAGE_SETTINGS_KEY = "devora_mock_settings_v1";
const DEFAULT_SETTINGS = {
  email: "support@devoranaturals.com",
  phone: "+91 (800) 456-7890",
  address: "Kerala Botanical Organic Farm, India",
  whatsapp: "8608540400"
};

function getLocalSettings() {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  const stored = localStorage.getItem(LOCAL_STORAGE_SETTINGS_KEY);
  return stored ? JSON.parse(stored) : DEFAULT_SETTINGS;
}

function saveLocalSettings(settings) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_SETTINGS_KEY, JSON.stringify(settings));
  }
}

export async function getContactDetails() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .limit(1)
        .single();
      if (!error && data) return data;
    } catch (err) {
      console.warn("Supabase getContactDetails fallback to local:", err);
    }
  }
  return getLocalSettings();
}

export async function updateContactDetails(settingsData) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: existing } = await supabase.from("settings").select("*").limit(1).maybeSingle();
      
      if (existing) {
        const { data, error } = await supabase
          .from("settings")
          .update(settingsData)
          .eq("id", existing.id)
          .select();
        if (!error && data && data.length > 0) {
          saveLocalSettings(data[0]);
          return data[0];
        }
      } else {
        const { data, error } = await supabase
          .from("settings")
          .insert([settingsData])
          .select();
        if (!error && data && data.length > 0) {
          saveLocalSettings(data[0]);
          return data[0];
        }
      }
    } catch (err) {
      console.warn("Supabase updateContactDetails fallback to local:", err);
    }
  }
  
  const current = getLocalSettings();
  const updated = { ...current, ...settingsData };
  saveLocalSettings(updated);
  return updated;
}

// ================= CUSTOMER OPERATIONS =================
const LOCAL_STORAGE_CUSTOMERS_KEY = "devora_mock_customers_v1";

function getLocalCustomers() {
  if (typeof window === "undefined") return [];
  const stored = localStorage.getItem(LOCAL_STORAGE_CUSTOMERS_KEY);
  return stored ? JSON.parse(stored) : [];
}

function saveLocalCustomers(customers) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_CUSTOMERS_KEY, JSON.stringify(customers));
  }
}

export async function getCustomers() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .order("created_at", { ascending: false });
      if (!error && data && data.length > 0) return data;
    } catch (err) {
      console.warn("Supabase getCustomers fallback to local:", err);
    }
  }
  return getLocalCustomers();
}

export async function registerCustomer(customerData) {
  const localId = `cust-${Date.now()}`;
  const newCustomer = {
    ...customerData,
    id: localId,
    created_at: new Date().toISOString(),
  };

  if (isSupabaseConfigured && supabase) {
    try {
      const { id, ...supabasePayload } = newCustomer;
      const { data, error } = await supabase
        .from("customers")
        .insert([supabasePayload])
        .select();
      if (!error && data && data.length > 0) {
        const saved = data[0];
        const customers = getLocalCustomers();
        saveLocalCustomers([saved, ...customers.filter(c => c.id !== saved.id)]);
        return saved;
      }
    } catch (err) {
      console.warn("Supabase registerCustomer fallback to local:", err);
    }
  }
  
  const customers = getLocalCustomers();
  const exists = customers.find(c => c.email === customerData.email);
  if (exists) throw new Error("Email already registered");
  
  const updated = [newCustomer, ...customers];
  saveLocalCustomers(updated);
  return newCustomer;
}

export async function loginCustomerUser(email, password) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("customers")
        .select("*")
        .eq("email", email)
        .eq("password", password)
        .maybeSingle();
      if (!error && data) return data;
    } catch (err) {
      console.warn("Supabase loginCustomerUser fallback to local:", err);
    }
  }
  
  const customers = getLocalCustomers();
  const customer = customers.find(c => c.email === email && c.password === password);
  if (!customer) throw new Error("Invalid email or password");
  return customer;
}

export async function updateCustomer(id, dataToUpdate) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("customers")
        .update(dataToUpdate)
        .eq("id", id)
        .select();
      if (!error && data && data.length > 0) {
        const updated = data[0];
        const customers = getLocalCustomers();
        const index = customers.findIndex(c => String(c.id) === String(id));
        if (index !== -1) {
          customers[index] = { ...customers[index], ...updated };
          saveLocalCustomers(customers);
        }
        return updated;
      }
    } catch (err) {
      console.warn("Supabase updateCustomer fallback to local:", err);
    }
  }
  
  const customers = getLocalCustomers();
  const index = customers.findIndex(c => String(c.id) === String(id));
  if (index !== -1) {
    customers[index] = { ...customers[index], ...dataToUpdate };
    saveLocalCustomers(customers);
    return customers[index];
  }
  throw new Error("Customer not found");
}

// ================= STOREFRONT CMS SETTINGS =================
const LOCAL_STORAGE_STOREFRONT_KEY = "devora_mock_storefront_v1";
const DEFAULT_STOREFRONT_SETTINGS = {
  heroBgGradientStart: "#064e3b",
  heroBgGradientEnd: "#065f46",
  heroBgImage: "",
  bestsellerEnabled: true,
  bestsellerTitle: "Kumkumadi Saffron Glow Oil",
  bestsellerSubtitle: "Bestseller",
  bestsellerImage: "https://images.unsplash.com/photo-1608248597263-00079e96047c?auto=format&fit=crop&w=800&q=80",
  heroHeading: "Natural Care For Your Skin, Hair & Soul",
  heroDescription: "Elevate your daily self-care ritual with handcrafted Kumkumadi oils, wild-harvested Bhringraj scalp tonics, and sacred organic Sambrani dhoop.",
  promoBannerEnabled: false,
  promoBannerTitle: "Discover Our New Collection",
  promoBannerSubtitle: "Special Offer",
  promoBannerImage: "https://images.unsplash.com/photo-1615397323282-311ab261291b?auto=format&fit=crop&w=1200&h=400&q=80"
};

function getLocalStorefrontSettings() {
  if (typeof window === "undefined") return DEFAULT_STOREFRONT_SETTINGS;
  const stored = localStorage.getItem(LOCAL_STORAGE_STOREFRONT_KEY);
  return stored ? JSON.parse(stored) : DEFAULT_STOREFRONT_SETTINGS;
}

function saveLocalStorefrontSettings(settings) {
  if (typeof window !== "undefined") {
    localStorage.setItem(LOCAL_STORAGE_STOREFRONT_KEY, JSON.stringify(settings));
  }
}

export async function getStorefrontSettings() {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data, error } = await supabase
        .from("storefront_settings")
        .select("*")
        .limit(1)
        .maybeSingle();
      if (!error && data) return data;
    } catch (err) {
      console.warn("Supabase getStorefrontSettings fallback to local:", err);
    }
  }
  return getLocalStorefrontSettings();
}

export async function updateStorefrontSettings(settingsData) {
  if (isSupabaseConfigured && supabase) {
    try {
      const { data: existing } = await supabase.from("storefront_settings").select("*").limit(1).maybeSingle();
      
      if (existing) {
        const { data, error } = await supabase
          .from("storefront_settings")
          .update(settingsData)
          .eq("id", existing.id)
          .select();
        if (!error && data && data.length > 0) {
          saveLocalStorefrontSettings(data[0]);
          return data[0];
        }
      } else {
        const { data, error } = await supabase
          .from("storefront_settings")
          .insert([settingsData])
          .select();
        if (!error && data && data.length > 0) {
          saveLocalStorefrontSettings(data[0]);
          return data[0];
        }
      }
    } catch (err) {
      console.warn("Supabase updateStorefrontSettings fallback to local:", err);
    }
  }
  
  const current = getLocalStorefrontSettings();
  const updated = { ...current, ...settingsData };
  saveLocalStorefrontSettings(updated);
  return updated;
}

