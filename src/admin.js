import { supabase } from './supabase.js';

// List of allowed admin emails loaded from environment variables.
const ADMIN_EMAILS = (import.meta.env.VITE_ADMIN_EMAILS || '')
  .split(',')
  .map(email => email.trim())
  .filter(email => email.length > 0);

let currentUser = null;


// DOM
const authModal = document.getElementById('auth-modal');
const authOverlay = document.getElementById('auth-overlay');
const closeAuthBtn = document.getElementById('close-auth');
const authForm = document.getElementById('auth-form');
const authSubmitBtn = document.getElementById('auth-submit-btn');
const authError = document.getElementById('auth-error');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const userBtn = document.getElementById('admin-user-btn');

const adminContent = document.getElementById('admin-content');
const loginPrompt = document.getElementById('login-prompt');
const addProductForm = document.getElementById('add-product-form');
const addSubmitBtn = document.getElementById('add-submit-btn');
const formMsg = document.getElementById('form-msg');
const productsContainer = document.getElementById('admin-products');
const pImageUrl = document.getElementById('p-image-url');
const pImageFile = document.getElementById('p-image-file');
const imgTypeRadios = document.getElementsByName('image_type');

async function init() {
  await checkSession();
  setupListeners();
}

async function checkSession() {
  const { data: { session } } = await supabase.auth.getSession();

  if (session?.user && ADMIN_EMAILS.includes(session.user.email)) {
    currentUser = session.user;
  } else {
    currentUser = null;
    if (session?.user) {
      await supabase.auth.signOut(); // Ensure non-admins don't keep a session here
    }
  }
  updateUI();

  supabase.auth.onAuthStateChange((_event, session) => {
    if (session?.user && ADMIN_EMAILS.includes(session.user.email)) {
      currentUser = session.user;
    } else {
      currentUser = null;
    }
    updateUI();
  });
}

function updateUI() {
  if (currentUser) {
    userBtn.textContent = 'Sign Out';
    adminContent.style.display = 'grid';
    loginPrompt.style.display = 'none';
    loadProducts();
  } else {
    userBtn.textContent = 'Login';
    adminContent.style.display = 'none';
    loginPrompt.style.display = 'block';
  }
}

async function loadProducts() {
  productsContainer.innerHTML = '<p>Loading products...</p>';
  try {
    const { data, error } = await supabase.from('products').select('*').order('created_at', { ascending: false });
    if (error) throw error;

    if (data.length === 0) {
      productsContainer.innerHTML = '<p>No products found.</p>';
      return;
    }

    productsContainer.innerHTML = data.map(product => `
      <div class="admin-product-item">
        <img src="${product.image}" alt="${product.name}" loading="lazy">
        <h4 style="margin: 10px 0 5px;">${product.name}</h4>
        <p style="color: var(--color-text-light);">₹${product.price.toFixed(2)}</p>
        <p style="font-size: 0.85rem; text-transform: capitalize; margin-top: 5px;">${product.category}</p>
        <button class="edit-btn" data-id="${product.id}" data-price="${product.price}">Edit Price</button>
        <button class="delete-btn" data-id="${product.id}">Delete</button>
      </div>
    `).join('');

    // Attach delete listeners
    document.querySelectorAll('.delete-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        if (confirm('Are you sure you want to delete this product?')) {
          const id = e.target.getAttribute('data-id');
          const { error } = await supabase.from('products').delete().eq('id', id);
          if (error) {
            alert('Error deleting product: ' + error.message);
          } else {
            loadProducts(); // reload
          }
        }
      });
    });

    // Attach edit listeners
    document.querySelectorAll('.edit-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const id = e.target.getAttribute('data-id');
        const currentPrice = e.target.getAttribute('data-price');
        const newPrice = prompt('Enter new price (₹):', currentPrice);

        if (newPrice !== null && !isNaN(parseFloat(newPrice))) {
          const { error } = await supabase.from('products').update({ price: parseFloat(newPrice) }).eq('id', id);
          if (error) {
            alert('Error updating price: ' + error.message);
          } else {
            loadProducts(); // reload
          }
        } else if (newPrice !== null) {
          alert('Please enter a valid number.');
        }
      });
    });

  } catch (err) {
    productsContainer.innerHTML = `<p style="color: red;">Error: ${err.message}</p>`;
  }
}

function setupListeners() {
  userBtn.addEventListener('click', async () => {
    if (currentUser) {
      await supabase.auth.signOut();
    } else {
      authModal.classList.add('active');
      authOverlay.classList.add('active');
    }
  });

  closeAuthBtn.addEventListener('click', () => {
    authModal.classList.remove('active');
    authOverlay.classList.remove('active');
  });

  authOverlay.addEventListener('click', () => {
    authModal.classList.remove('active');
    authOverlay.classList.remove('active');
  });

  authForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    authError.style.display = 'none';
    authSubmitBtn.disabled = true;
    authSubmitBtn.textContent = 'Processing...';

    try {
      const emailToUse = emailInput.value.trim();
      
      // Check if email is in the allowed admin list before even attempting to log in
      if (!ADMIN_EMAILS.includes(emailToUse)) {
        throw new Error('Access denied: You are not authorized as an admin.');
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: emailToUse,
        password: passwordInput.value
      });
      if (error) throw error;

      authModal.classList.remove('active');
      authOverlay.classList.remove('active');
      authForm.reset();
    } catch (err) {
      authError.textContent = err.message;
      authError.style.display = 'block';
    } finally {
      authSubmitBtn.disabled = false;
      authSubmitBtn.textContent = 'Sign In';
    }
  });

  imgTypeRadios.forEach(radio => {
    radio.addEventListener('change', (e) => {
      if (e.target.value === 'url') {
        pImageUrl.style.display = 'block';
        pImageUrl.required = true;
        pImageFile.style.display = 'none';
        pImageFile.required = false;
      } else {
        pImageUrl.style.display = 'none';
        pImageUrl.required = false;
        pImageFile.style.display = 'block';
        pImageFile.required = true;
      }
    });
  });

  addProductForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    addSubmitBtn.disabled = true;
    addSubmitBtn.textContent = 'Adding...';
    formMsg.textContent = '';
    formMsg.style.color = 'inherit';

    let finalImageUrl = '';
    const imageType = document.querySelector('input[name="image_type"]:checked').value;

    try {
      if (imageType === 'url') {
        finalImageUrl = pImageUrl.value;
      } else {
        const file = pImageFile.files[0];
        if (!file) throw new Error('Please select an image file.');

        const reader = new FileReader();
        finalImageUrl = await new Promise((resolve, reject) => {
          reader.onload = () => resolve(reader.result);
          reader.onerror = () => reject(new Error('Failed to read file'));
          reader.readAsDataURL(file);
        });
      }

      const newProduct = {
        name: document.getElementById('p-name').value,
        price: parseFloat(document.getElementById('p-price').value),
        category: document.getElementById('p-category').value,
        image: finalImageUrl,
      };

      const { error } = await supabase.from('products').insert([newProduct]);
      if (error) throw error;

      formMsg.textContent = 'Product added successfully!';
      formMsg.style.color = 'green';
      addProductForm.reset();

      // Reset radio and inputs
      document.querySelector('input[name="image_type"][value="url"]').checked = true;
      pImageUrl.style.display = 'block';
      pImageUrl.required = true;
      pImageFile.style.display = 'none';
      pImageFile.required = false;

      loadProducts();
    } catch (err) {
      formMsg.textContent = err.message;
      formMsg.style.color = 'red';
    } finally {
      addSubmitBtn.disabled = false;
      addSubmitBtn.textContent = 'Add Product';
    }
  });
}

document.addEventListener('DOMContentLoaded', init);
