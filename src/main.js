import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { supabase } from './supabase.js';

gsap.registerPlugin(ScrollTrigger);

// Product Data
let products = [];

// Cart State
let cart = JSON.parse(localStorage.getItem('aurawear_cart')) || [];
// Migrate old cart items to new format with sizes
cart = cart.map(item => {
  if (!item.cartItemId) {
    return { ...item, size: 'M', cartItemId: `${item.id}-M` };
  }
  return item;
});

let currentUser = null;
let isLoginMode = true; // true = login, false = register

// DOM Elements
const productGrid = document.getElementById('product-grid');
const cartBtn = document.getElementById('cart-btn');
const closeCartBtn = document.getElementById('close-cart');
const cartDrawer = document.getElementById('cart-drawer');
const cartOverlay = document.getElementById('cart-overlay');
const cartItemsContainer = document.getElementById('cart-items');
const cartCountElement = document.getElementById('cart-count');
const cartTotalElement = document.getElementById('cart-total-price');
const navbar = document.querySelector('.navbar');
const checkoutBtn = document.querySelector('.checkout-btn');
const authModal = document.getElementById('auth-modal');
const authOverlay = document.getElementById('auth-overlay');
const closeAuthBtn = document.getElementById('close-auth');
const authForm = document.getElementById('auth-form');
const authTitle = document.getElementById('auth-title');
const authSubtitle = document.getElementById('auth-subtitle');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authToggleBtn = document.getElementById('auth-toggle-btn');
const authToggleText = document.getElementById('auth-toggle-text');
const authError = document.getElementById('auth-error');
const userBtn = document.getElementById('user-btn');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');

// Initialize App
async function init() {
  checkUserSession();
  checkPaymentStatus();
  await fetchProducts();
  renderProducts();
  updateCartUI();
  setupEventListeners();
  initAnimations();
}

async function fetchProducts() {
  try {
    const { data, error } = await supabase.from('products').select('*');
    if (error) throw error;
    products = data || [];
  } catch (err) {
    console.error('Error fetching products:', err);
    productGrid.innerHTML = '<p class="error-msg">Failed to load products. Please try again later.</p>';
  }
}

// Auth Functions
async function checkUserSession() {
  const { data: { session } } = await supabase.auth.getSession();
  currentUser = session?.user || null;
  updateUserUI();
  
  supabase.auth.onAuthStateChange((_event, session) => {
    currentUser = session?.user || null;
    updateUserUI();
  });
}

function updateUserUI() {
  if (currentUser) {
    userBtn.textContent = 'Sign Out';
    userBtn.style.color = 'var(--color-accent)'; // active state
  } else {
    userBtn.textContent = 'Login / Register';
    userBtn.style.color = 'var(--color-text)'; // inactive state
  }
}

function openAuthModal() {
  authModal.classList.add('active');
  authOverlay.classList.add('active');
  closeCart(); // close cart if open
  document.body.style.overflow = 'hidden';
}

function closeAuthModal() {
  authModal.classList.remove('active');
  authOverlay.classList.remove('active');
  authForm.reset();
  authError.style.display = 'none';
  document.body.style.overflow = '';
}

function toggleAuthMode() {
  isLoginMode = !isLoginMode;
  authError.style.display = 'none';
  if (isLoginMode) {
    authTitle.textContent = 'Welcome Back';
    authSubtitle.textContent = 'Sign in to continue to checkout.';
    authSubmitBtn.textContent = 'Sign In';
    authToggleText.textContent = "Don't have an account?";
    authToggleBtn.textContent = 'Register';
  } else {
    authTitle.textContent = 'Create Account';
    authSubtitle.textContent = 'Join AuraWear for a faster checkout.';
    authSubmitBtn.textContent = 'Register';
    authToggleText.textContent = 'Already have an account?';
    authToggleBtn.textContent = 'Sign In';
  }
}

// Check URL parameters for Stripe payment status
function checkPaymentStatus() {
  const query = new URLSearchParams(window.location.search);
  if (query.get('success')) {
    alert('Payment successful! Thank you for your order.');
    cart = []; // Clear the cart
    saveCart();
    // Remove query params from URL
    window.history.replaceState({}, document.title, '/');
  } else if (query.get('canceled')) {
    alert('Payment was canceled. You can try again when you are ready.');
    window.history.replaceState({}, document.title, '/');
  }
}

// Render Products
function renderProducts(filter = 'all') {
  const filteredProducts = filter === 'all' 
    ? products 
    : products.filter(p => p.category === filter);

  productGrid.innerHTML = filteredProducts.map(product => `
    <div class="product-card" data-id="${product.id}">
      <div class="product-image-container">
        <img src="${product.image}" alt="${product.name}" class="product-image" loading="lazy">
        <button class="add-to-cart-btn" data-id="${product.id}">Add to Cart</button>
      </div>
      <div class="product-info">
        <div>
          <h3 class="product-title">${product.name}</h3>
        </div>
        <div class="product-price">₹${product.price.toFixed(2)}</div>
      </div>
      <div class="product-sizes">
        <span class="size-label">Size</span>
        <div class="size-options">
          <button class="size-btn" data-size="S">S</button>
          <button class="size-btn active" data-size="M">M</button>
          <button class="size-btn" data-size="L">L</button>
          <button class="size-btn" data-size="XL">XL</button>
        </div>
      </div>
    </div>
  `).join('');

  // Add event listeners for size selection
  document.querySelectorAll('.size-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const container = e.target.closest('.size-options');
      container.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
    });
  });

  // Add event listeners to newly rendered buttons
  document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.getAttribute('data-id');
      const card = e.target.closest('.product-card');
      const activeSizeBtn = card.querySelector('.size-btn.active');
      const size = activeSizeBtn ? activeSizeBtn.getAttribute('data-size') : 'M';
      addToCart(id, size);
    });
  });

  // Simple fade-in animation for products
  gsap.fromTo('.product-card', 
    { opacity: 0, y: 20 }, 
    { opacity: 1, y: 0, duration: 0.6, stagger: 0.1, ease: 'power3.out' }
  );
}

// Cart Functions
function addToCart(productId, size) {
  const product = products.find(p => p.id === productId);
  const cartItemId = `${productId}-${size}`;
  const existingItem = cart.find(item => item.cartItemId === cartItemId);

  if (existingItem) {
    existingItem.quantity += 1;
  } else {
    cart.push({ ...product, cartItemId, size, quantity: 1 });
  }

  saveCart();
  updateCartUI();
  openCart();
}

function removeFromCart(cartItemId) {
  cart = cart.filter(item => item.cartItemId !== cartItemId);
  saveCart();
  updateCartUI();
}

function updateQuantity(cartItemId, change) {
  const item = cart.find(item => item.cartItemId === cartItemId);
  if (item) {
    item.quantity += change;
    if (item.quantity <= 0) {
      removeFromCart(cartItemId);
    } else {
      saveCart();
      updateCartUI();
    }
  }
}

function saveCart() {
  localStorage.setItem('aurawear_cart', JSON.stringify(cart));
}

function updateCartUI() {
  // Update count
  const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);
  cartCountElement.textContent = totalItems;

  // Update total price
  const totalPrice = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  cartTotalElement.textContent = `₹${totalPrice.toFixed(2)}`;

  // Render items
  if (cart.length === 0) {
    cartItemsContainer.innerHTML = '<p class="empty-cart-msg">Your cart is currently empty.</p>';
  } else {
    cartItemsContainer.innerHTML = cart.map(item => `
      <div class="cart-item">
        <img src="${item.image}" alt="${item.name}" class="cart-item-img">
        <div class="cart-item-details">
          <div class="cart-item-title">${item.name}</div>
          <div class="cart-item-size">Size: ${item.size}</div>
          <div class="cart-item-price">₹${item.price.toFixed(2)}</div>
          <div class="cart-item-actions">
            <div class="qty-controls">
              <button class="qty-btn minus" data-id="${item.cartItemId}">-</button>
              <span>${item.quantity}</span>
              <button class="qty-btn plus" data-id="${item.cartItemId}">+</button>
            </div>
            <button class="remove-btn" data-id="${item.cartItemId}">Remove</button>
          </div>
        </div>
      </div>
    `).join('');

    // Attach event listeners for cart item actions
    cartItemsContainer.querySelectorAll('.qty-btn.minus').forEach(btn => {
      btn.addEventListener('click', (e) => updateQuantity(e.target.dataset.id, -1));
    });
    cartItemsContainer.querySelectorAll('.qty-btn.plus').forEach(btn => {
      btn.addEventListener('click', (e) => updateQuantity(e.target.dataset.id, 1));
    });
    cartItemsContainer.querySelectorAll('.remove-btn').forEach(btn => {
      btn.addEventListener('click', (e) => removeFromCart(e.target.dataset.id));
    });
  }
}

// UI Interactions
function openCart() {
  cartDrawer.classList.add('active');
  cartOverlay.classList.add('active');
  document.body.style.overflow = 'hidden'; // Prevent scrolling
}

function closeCart() {
  cartDrawer.classList.remove('active');
  cartOverlay.classList.remove('active');
  document.body.style.overflow = '';
}

function setupEventListeners() {
  cartBtn.addEventListener('click', openCart);
  closeCartBtn.addEventListener('click', closeCart);
  cartOverlay.addEventListener('click', closeCart);
  checkoutBtn.addEventListener('click', handleCheckout);

  // Category Filters
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      filterBtns.forEach(b => b.classList.remove('active'));
      e.target.classList.add('active');
      const filter = e.target.getAttribute('data-filter');
      renderProducts(filter);
    });
  });

  // Auth Event Listeners
  userBtn.addEventListener('click', async () => {
    if (currentUser) {
      if (confirm('Do you want to sign out?')) {
        await supabase.auth.signOut();
        alert('You have been signed out.');
      }
    } else {
      openAuthModal();
    }
  });
  closeAuthBtn.addEventListener('click', closeAuthModal);
  authOverlay.addEventListener('click', closeAuthModal);
  authToggleBtn.addEventListener('click', toggleAuthMode);
  
  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.style.display = 'none';
    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = 'Processing...';
    
    const email = emailInput.value;
    const password = passwordInput.value;
    
    try {
      if (isLoginMode) {
        const { data, error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        currentUser = data.user;
        updateUserUI();
      } else {
        const { data, error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
        
        // Supabase might require email verification
        if (!data.session) {
          alert('Registration successful! Please check your email to verify your account before continuing.');
          closeAuthModal();
          return;
        }
        currentUser = data.user;
        updateUserUI();
      }
      
      closeAuthModal();
      // If we are checking out, proceed to checkout
      if (cart.length > 0) {
        openCart();
        handleCheckout();
      } else {
        alert(isLoginMode ? 'Signed in successfully!' : 'Registration successful!');
      }
    } catch (error) {
      authError.textContent = error.message;
      authError.style.display = 'block';
    } finally {
      authSubmitBtn.disabled = false;
      authSubmitBtn.textContent = isLoginMode ? 'Sign In' : 'Register';
    }
  });

  // Navbar scroll effect
  window.addEventListener('scroll', () => {
    if (window.scrollY > 50) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
  });
}

// Stripe Checkout Integration
async function handleCheckout() {
  if (cart.length === 0) {
    alert('Your cart is empty!');
    return;
  }

  if (!currentUser) {
    openAuthModal();
    return;
  }

  // Disable button to prevent double clicks
  checkoutBtn.textContent = 'Processing...';
  checkoutBtn.disabled = true;

  try {
    const backendUrl = `${window.location.protocol}//${window.location.hostname}:4242`;
    const response = await fetch(`${backendUrl}/create-checkout-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ items: cart }),
    });

    const data = await response.json();

    if (data.url) {
      window.location.href = data.url; // Redirect to Stripe Checkout
    } else {
      throw new Error(data.error || 'Failed to create checkout session');
    }
  } catch (error) {
    console.error('Checkout error:', error);
    alert('An error occurred during checkout. Please try again.');
  } finally {
    checkoutBtn.textContent = 'Checkout';
    checkoutBtn.disabled = false;
  }
}

// GSAP Animations
function initAnimations() {
  // Hero Animation
  gsap.to('.hero-content', {
    y: 0,
    opacity: 1,
    duration: 1.2,
    ease: 'power3.out',
    delay: 0.2
  });

  // Product Grid Animation
  gsap.utils.toArray('.product-card').forEach((card, i) => {
    gsap.to(card, {
      scrollTrigger: {
        trigger: card,
        start: 'top 85%',
        toggleActions: 'play none none reverse'
      },
      y: 0,
      opacity: 1,
      duration: 0.8,
      ease: 'power3.out',
      delay: i * 0.1
    });
  });
}

// Run
document.addEventListener('DOMContentLoaded', init);
