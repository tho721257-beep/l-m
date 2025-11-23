document.addEventListener('DOMContentLoaded', function() {

    const products = [
        { id: 1, name: "Vanilla Latte", price: 25, rating: 4.9, image: "img_product.png", type: "popular", isHot: true, isCold: true },
        { id: 2, name: "Espresso", price: 15, rating: 5.0, image: "espresso.png", type: "popular", isHot: true, isCold: true },
        { id: 3, name: "Hazelnut Latte", price: 30, rating: 4.9, image: "cafe1.png", type: "popular", isHot: true, isCold: true },
        { id: 4, name: "Sandwich", price: 12, rating: 4.5, image: "banh1.png", type: "menu", isHot: true, isCold: false },
        { id: 5, name: "Hot Milk", price: 29, rating: 4.8, image: "cafe3.png", type: "menu", isHot: true, isCold: false },
        { id: 6, name: "Coffee Ice Cream", price: 222, rating: 4.9, image: "kem.png", type: "menu", isHot: false, isCold: true },
        { id: 7, name: "Cappuccino", price: 32, rating: 4.7, image: "cafe4.png", type: "menu", isHot: true, isCold: true },
        { id: 8, name: "Moccacino", price: 22, rating: 4.6, image: "cafe5.png", type: "menu", isHot: true, isCold: true },
        { id: 9, name: "Waffle Ice Cream", price: 120, rating: 5.0, image: "banh2.png", type: "menu", isHot: false, isCold: true }
    ];

    let cart = []; 

    window.addToCart = function(id) {
        const product = products.find(p => p.id === id);
        const existingItem = cart.find(item => item.id === id);

        if (existingItem) {
            existingItem.quantity++;
        } else {
            cart.push({ ...product, quantity: 1 });
        }

        updateCartCount();
        showToast('Đã thêm ' + product.name + ' vào giỏ!');
    };

    function updateCartCount() {
        const badge = document.getElementById('cart-badge');
        const totalItems = cart.reduce((sum, item) => sum + item.quantity, 0);

        if (totalItems > 0) {
            badge.style.display = 'block';
            badge.innerText = totalItems;
        } else {
            badge.style.display = 'none';
        }
    }

    const openCartBtn = document.getElementById('openCartBtn');
    const cartModal = document.getElementById('cartModal');
    const cartContainer = document.getElementById('cart-items-container');
    const cartTotalPrice = document.getElementById('cart-total-price');

    openCartBtn.addEventListener('click', function(e) {
        e.preventDefault();
        renderCart();
        cartModal.style.display = 'flex';
    });

    function renderCart() {
        cartContainer.innerHTML = '';
        let total = 0;

        if (cart.length === 0) {
            cartContainer.innerHTML = '<p class="text-center text-muted">Giỏ hàng trống trơn!</p>';
        } else {
            cart.forEach(item => {
                const itemTotal = item.price * item.quantity;
                total += itemTotal;

                cartContainer.innerHTML += `
                    <div class="cart-item">
                        <img src="${item.image}" alt="${item.name}">
                        <div class="cart-item-info">
                            <h5>${item.name}</h5>
                            <p>${item.price} K x ${item.quantity} = <strong>${itemTotal} K</strong></p>
                        </div>
                        <button class="btn-remove-item" onclick="removeFromCart(${item.id})">
                            <i class="bi bi-trash"></i>
                        </button>
                    </div>
                `;
            });
        }
        cartTotalPrice.innerText = total + " K";
    }

    window.removeFromCart = function(id) {
        cart = cart.filter(item => item.id !== id);
        updateCartCount();
        renderCart(); 
    };


    window.closeCartModal = function() {
        cartModal.style.display = 'none';
    };

    cartModal.addEventListener('click', function(e) {
        if (e.target === cartModal) closeCartModal();
    });

    // --- LOGIC THANH TOÁN QR, TIMER & GIẢ LẬP AUTO-CHECK ---
    
    const qrModal = document.getElementById('qrModal');
    let countdownInterval;
    let checkPaymentInterval;

    window.checkout = function() {
        if (cart.length === 0) {
            showToast("Giỏ hàng đang trống bạn ơi!", "error");
            return;
        }

        // 1. Tính tổng tiền
        let totalAmountK = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
        let totalAmountVND = totalAmountK * 1000; // Đổi từ K sang VNĐ

        // 2. Tạo link QR VietQR
        const BANK_ID = 'MB';
        const ACCOUNT_NO = '0396631958536';
        const ACCOUNT_NAME = 'HO THANH';
        const DESCRIPTION = 'Thanh toan Sober Coffee';

        const qrUrl = `https://img.vietqr.io/image/${BANK_ID}-${ACCOUNT_NO}-compact2.png?amount=${totalAmountVND}&addInfo=${DESCRIPTION}&accountName=${ACCOUNT_NAME}`;

        // 3. Gán vào ảnh và text
        document.getElementById('qr-code-img').src = qrUrl;
        document.getElementById('qr-amount-text').innerText = `Tổng tiền: ${totalAmountK}.000 VNĐ`;
        
        // 4. Reset trạng thái modal
        document.getElementById('qr-expired-overlay').style.display = 'none';
        document.getElementById('payment-status').innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span> Đang chờ thanh toán...';
        document.getElementById('payment-status').className = 'text-muted fst-italic mb-3';

        // 5. Hiện Modal QR và ẩn Modal Giỏ hàng
        closeCartModal();
        qrModal.style.display = 'flex';
        
        // 6. Bắt đầu đếm ngược 5 phút (300 giây)
        startTimer(300); 
        
        // 7. Bắt đầu giả lập kiểm tra thanh toán
        simulatePaymentCheck();
    };

    function startTimer(duration) {
        clearInterval(countdownInterval); // Xóa timer cũ nếu có
        let timer = duration, minutes, seconds;
        const display = document.getElementById('qr-timer');
        
        countdownInterval = setInterval(function () {
            minutes = parseInt(timer / 60, 10);
            seconds = parseInt(timer % 60, 10);

            minutes = minutes < 10 ? "0" + minutes : minutes;
            seconds = seconds < 10 ? "0" + seconds : seconds;

            display.textContent = minutes + ":" + seconds;

            if (--timer < 0) {
                // HẾT GIỜ
                clearInterval(countdownInterval);
                clearInterval(checkPaymentInterval); // Dừng kiểm tra thanh toán
                document.getElementById('qr-expired-overlay').style.display = 'flex';
                display.textContent = "00:00";
                document.getElementById('payment-status').innerText = "Giao dịch đã hết hạn.";
                document.getElementById('payment-status').className = "text-danger fw-bold mb-3";
            }
        }, 1000);
    }

    // --- HÀM GIẢ LẬP: TỰ ĐỘNG BÁO THÀNH CÔNG ---
    function simulatePaymentCheck() {
        clearInterval(checkPaymentInterval);
        // Giả vờ chờ 15 giây rồi báo thành công
        let checkCount = 0;
        checkPaymentInterval = setInterval(() => {
            checkCount++;
            console.log("Đang kiểm tra giao dịch lần: " + checkCount);
            
            // Giả sử sau 15 giây thì khách thanh toán xong
            if (checkCount === 15) {
                clearInterval(checkPaymentInterval);
                clearInterval(countdownInterval); // Dừng đồng hồ
                completePaymentAuto();
            }
        }, 1000); 
    }

    function completePaymentAuto() {
        // Cập nhật giao diện QR thành công
        document.getElementById('payment-status').innerHTML = '<i class="bi bi-check-circle-fill text-success"></i> Thanh toán thành công!';
        document.getElementById('payment-status').className = "text-success fw-bold mb-3 fs-5";
        
        showToast("Đã nhận được tiền! Cảm ơn bạn ❤️");
        
        // Đợi 2 giây rồi đóng modal và xóa giỏ hàng
        setTimeout(() => {
            cart = [];
            updateCartCount();
            closeQrModal();
        }, 2000);
    }

    window.closeQrModal = function() {
        qrModal.style.display = 'none';
        clearInterval(countdownInterval); // Dừng đếm ngược khi đóng modal
        clearInterval(checkPaymentInterval); // Dừng check thanh toán
    };

    // --- KẾT THÚC LOGIC QR ---

    // Hàm xử lý sự kiện click vào tag Hot/Cold
    window.toggleTag = function(element) {
        // Xóa class active ở các tag anh em (cùng cha)
        const siblings = element.parentElement.children;
        for(let sib of siblings) {
            if(sib !== element) sib.classList.remove('active');
        }
        // Toggle class active cho phần tử được click
        element.classList.toggle('active');
    }

    function renderProducts(data, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;
        container.innerHTML = '';

        data.forEach(product => {
            let tagsHtml = '';
            // Thêm onclick="toggleTag(this)" vào các span
            if (product.isHot) tagsHtml += `<span class="tag tag-hot" onclick="toggleTag(this)">Hot</span>`;
            if (product.isCold) tagsHtml += `<span class="tag tag-cold" onclick="toggleTag(this)">Cold</span>`;

            const productHtml = `
                <div class="col-lg-4 col-md-6">
                    <div class="coffee-card">
                        <div class="card-image-wrapper">
                            <span class="rating-badge"><i class="bi bi-star-fill text-warning"></i> ${product.rating}</span>
                            <img src="${product.image}" alt="${product.name}">
                        </div>
                        <div class="card-content">
                            <h3>${product.name}</h3>
                            <div class="d-flex justify-content-between align-items-center mt-3">
                                <span class="price">${product.price} K</span>
                                <button class="btn-add-cart" onclick="addToCart(${product.id})"><i class="bi bi-cart-plus"></i></button>
                            </div>
                            <div class="tags mt-3">${tagsHtml}</div>
                        </div>
                    </div>
                </div>
            `;
            container.innerHTML += productHtml;
        });
    }


    renderProducts(products.filter(p => p.type === 'popular'), 'popular-container');
    renderProducts(products.filter(p => p.type === 'menu'), 'menu-container');

    const searchForm = document.querySelector('form[role="search"]');
    const searchInput = document.getElementById('searchInput');
    const searchModal = document.getElementById('searchModal');
    const modalResults = document.getElementById('modal-results-container');

    if (searchForm) {
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const searchText = searchInput.value.toLowerCase().trim();
            if (!searchText) return;
            const filteredProducts = products.filter(p => p.name.toLowerCase().includes(searchText));
            modalResults.innerHTML = '';
            if (filteredProducts.length > 0) {
                renderProducts(filteredProducts, 'modal-results-container');
            } else {
                modalResults.innerHTML = `<div class="text-center py-5"><i class="bi bi-emoji-frown" style="font-size: 4rem; color: var(--coffee-text);"></i><h4 class="mt-3" style="color: var(--coffee-dark);">Shop chưa cập nhập món này ạ!!!</h4></div>`;
            }
            searchModal.style.display = 'flex';
        });
    }
    window.closeSearchModal = function() { document.getElementById('searchModal').style.display = 'none'; };
    searchModal.addEventListener('click', function(e) { if (e.target === searchModal) closeSearchModal(); });

});

window.addEventListener('load', function() {
    const preloader = document.getElementById('preloader');
    
    if (preloader) {

        setTimeout(() => {
            preloader.style.opacity = '0'; 
            
            setTimeout(() => {
                preloader.style.display = 'none';
            }, 500);
        }, 500);
    }
});

function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    
    const toast = document.createElement('div');
    toast.classList.add('toast-message');
    
    let icon = 'bi-check-circle-fill'; 
    if (type === 'error') icon = 'bi-exclamation-circle-fill'; 
    
    toast.innerHTML = `
        <i class="bi ${icon}"></i>
        <span class="fw-bold">${message}</span>
    `;

    container.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}


let isLoggedIn = false;

let currentUser = {
    name: "Guest",
    avatar: "https://via.placeholder.com/40/5C3D2E/FFF?text=U" 
};


const sampleUser = { username: "admin", password: "123", name: "Admin" };

const loginModal = document.getElementById('loginModal');
const btnLogin = document.getElementById('btnLogin');

const loginContainer = document.getElementById('login-container');
const signupContainer = document.getElementById('signup-container');

function openLoginModal() {
    if (isLoggedIn) {
        handleLogout();
    } else {
        loginContainer.style.display = 'block';
        signupContainer.style.display = 'none';
        loginModal.style.display = 'flex';
    }
}

function closeLoginModal() {
    loginModal.style.display = 'none';
}

loginModal.addEventListener('click', function(e) {
    if (e.target === loginModal) closeLoginModal();
});

window.toggleAuthMode = function() {
    if (loginContainer.style.display === 'none') {
      
        loginContainer.style.display = 'block';
        signupContainer.style.display = 'none';
    } else {
 
        loginContainer.style.display = 'none';
        signupContainer.style.display = 'block';
    }
};


window.handleLogin = function(e) {
    e.preventDefault();
    const userIn = document.getElementById('username').value;
    const passIn = document.getElementById('password').value;

    if (userIn === sampleUser.username && passIn === sampleUser.password) {
        loginSuccess(sampleUser.name);
    } else {
        showToast("Sai tài khoản hoặc mật khẩu!", "error");
    }
};


window.handleSignup = function(e) {
    e.preventDefault();
    const regName = document.getElementById('reg-username').value;
    

    showToast("Đăng ký thành công! Đang đăng nhập...");
    

    setTimeout(() => {
        loginSuccess(regName);
    }, 1000);
};


window.socialLogin = function(provider) {
    
    showToast(`Đang kết nối với ${provider}...`);
    
    setTimeout(() => {
        
        const fakeName = `${provider} User`;
        loginSuccess(fakeName);
    }, 1500);
};

function loginSuccess(name) {
    isLoggedIn = true;
    currentUser.name = name;
    
    showToast(`Chào mừng trở lại, ${name}!`);
    closeLoginModal();
    updateNavbarUser();
}

function handleLogout() {
    if(confirm("Bạn có chắc muốn đăng xuất?")) {
        isLoggedIn = false;
        currentUser.name = "Guest";
        showToast("Đã đăng xuất thành công.");
        
        btnLogin.innerHTML = 'Login';
        
        document.getElementById('username').value = '';
        document.getElementById('password').value = '';
    }
}

function updateNavbarUser() {
    btnLogin.innerHTML = `<i class="bi bi-person-circle me-2"></i> ${currentUser.name}`;
}

// --- LOGIC BOOKING MODAL (MỚI) ---
const bookingModal = document.getElementById('bookingModal');

window.openBookingModal = function() {
    bookingModal.style.display = 'flex';
}

window.closeBookingModal = function() {
    bookingModal.style.display = 'none';
}

bookingModal.addEventListener('click', function(e) {
    if (e.target === bookingModal) closeBookingModal();
});

window.handleBooking = function(e) {
    e.preventDefault();
    // Ở đây có thể lấy dữ liệu form nếu cần
    // const name = e.target.querySelector('input[type="text"]').value;
    
    // Giả lập gửi yêu cầu
    const btn = e.target.querySelector('button[type="submit"]');
    const originalText = btn.innerText;
    btn.innerText = "Đang xử lý...";
    btn.disabled = true;

    setTimeout(() => {
        showToast("Đặt bàn thành công! Chúng tôi sẽ liên hệ sớm.");
        closeBookingModal();
        e.target.reset(); // Xóa form
        btn.innerText = originalText;
        btn.disabled = false;
    }, 1500);
};