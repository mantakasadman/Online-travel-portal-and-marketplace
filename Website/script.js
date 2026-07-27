let cart = JSON.parse(localStorage.getItem('aamerbazarCart')) || [];
            const SHEETDB_API_URL_1 =                'https://sheetdb.io/api/v1/7fw8f4m3toc6n';   const SHEETDB_API_URL_2 =     'https://sheetdb.io/api/v1/jcikxc91c9fp5';
        const BKASH_NUMBER      = '01621011313';
        const DELIVERY_CHARGE   = 0;
let selectedBkashType = 'advance';

/* ── Button lock/unlock ── */
function syncSubmitButton() {
    const isBkash  = document.getElementById('pay-bkash').checked;
    const trxid    = document.getElementById('bkash-trxid').value.trim();
    const btn      = document.getElementById('submit-btn');
    const hint     = document.getElementById('trxid-hint');
    const trxField = document.getElementById('bkash-trxid');
    const btnText  = document.getElementById('btn-text');

    if (!isBkash) {
        btn.classList.remove('locked');
        btn.classList.add('active');
        btn.disabled = false;
        hint.classList.remove('show');
        trxField.classList.remove('trxid-pulse');
        btnText.innerHTML = `<i class="fas fa-shopping-bag"></i> Place Order — ৳<span id="btn-total">${document.getElementById('checkout-total').textContent}</span>`;
        return;
    }

    if (trxid.length > 0) {
        btn.classList.remove('locked');
        btn.classList.add('active');
        btn.disabled = false;
        hint.classList.remove('show');
        trxField.classList.remove('trxid-pulse');
        btnText.innerHTML = `<i class="fas fa-shopping-bag"></i> Place Order — ৳<span id="btn-total">${document.getElementById('checkout-total').textContent}</span>`;
    } else {
        btn.classList.remove('active');
        btn.classList.add('locked');
        btn.disabled = true;
        hint.classList.add('show');
        trxField.classList.add('trxid-pulse');
        btnText.innerHTML = `<i class="fas fa-lock"></i> Place Order`;
    }
}

function onTrxIdInput() {
    syncSubmitButton();
}

/* ── Thana / Upazila data ── */
const THANA_DATA = {
    'Chittagong':       ['Kotwali','Panchlaish','Bayazid','Chandgaon','Pahartali','Halishahar','Akbar Shah','Double Mooring','Bandar','Sadarghat','Bakalia','Khulshi','Sitakunda','Mirsharai','Sandwip','Fatikchhari','Hathazari','Raozan','Rangunia','Boalkhali','Patiya','Anwara','Chandanaish','Satkania','Lohagara','Banshkhali'],
    "Cox's Bazar":      ['Sadar','Ramu','Ukhia','Teknaf','Maheshkhali','Kutubdia','Pekua','Chakaria'],
    'Comilla':          ['Kotwali','Sadarsouth','Debidwar','Barura','Brahmanpara','Chandina','Chauddagram','Daudkandi','Homna','Laksam','Muradnagar','Nangalkot','Meghna','Burichong','Titas','Monohorganj','Lalmai'],
    'Feni':             ['Sadar','Chhagalnaiya','Daganbhuiyan','Parshuram','Sonagazi','Fulgazi'],
    'Noakhali':         ['Sadar','Companiganj','Begumganj','Hatiya','Senbagh','Chatkhil','Subarnachar','Kabirhat'],
    'Lakshmipur':       ['Sadar','Raipur','Ramgati','Ramganj','Kamalnagar'],
    'Chandpur':         ['Sadar','Faridganj','Haimchar','Kachua','Matlab North','Matlab South','Shahrasti'],
    'Brahmanbaria':     ['Sadar','Ashuganj','Akhaura','Kasba','Nabinagar','Sarail','Bijoynagar','Nasirnagar','Bancharampur'],
    'Dhaka':            ['Adabor','Badda','Bangshal','Cantonment','Demra','Dhanmondi','Gulshan','Hazaribagh','Jatrabari','Kafrul','Kalabagan','Kamrangirchar','Khilgaon','Khilkhet','Kotwali','Lalbagh','Mirpur','Mohammadpur','Motijheel','New Market','Pallabi','Paltan','Ramna','Sabujbagh','Shah Ali','Sher-e-Bangla Nagar','Shyampur','Sutrapur','Tejgaon','Tejgaon Industrial','Turag','Uttar Khan','Vatara','Wari'],
    'Narayanganj':      ['Sadar','Araihazar','Bandar','Rupganj','Sonargaon'],
    'Gazipur':          ['Gazipur Sadar','Kaliakair','Kapasia','Kaliganj','Sreepur'],
    'Manikganj':        ['Sadar','Daulatpur','Ghior','Harirampur','Saturia','Shivalaya','Singair'],
    'Narsingdi':        ['Sadar','Belabo','Monohardi','Palash','Raipura','Shibpur'],
    'Munshiganj':       ['Sadar','Gazaria','Lohajang','Sirajdikhan','Sreenagar','Tongibari'],
    'Kishoreganj':      ['Sadar','Austagram','Bajitpur','Bhairab','Hossainpur','Itna','Katiadi','Kuliarchar','Mithamain','Nikli','Pakundia','Tarail'],
    'Sylhet':           ['Sadar','Beanibazar','Bishwanath','Companiganj','Fenchuganj','Golapganj','Gowainghat','Jaintiapur','Kanaighat','Osmaninagar','South Surma','Zakiganj','Balaganj'],
    'Moulvibazar':      ['Sadar','Barlekha','Juri','Kamalganj','Kulaura','Rajnagar','Sreemangal'],
    'Habiganj':         ['Sadar','Ajmiriganj','Baniachong','Bahubal','Chunarughat','Lakhai','Madhabpur','Nabiganj'],
    'Sunamganj':        ['Sadar','Bishwamvarpur','Chhatak','Derai','Dharampasha','Dowarabazar','Jagannathpur','Jamalganj','Sullah','Tahirpur'],
    'Rajshahi':         ['Sadar','Bagha','Bagmara','Charghat','Durgapur','Godagari','Mohanpur','Paba','Puthia','Tanore'],
    'Chapainawabganj':  ['Sadar','Bholahat','Gomastapur','Nachole','Shibganj'],
    'Natore':           ['Sadar','Baraigram','Bagatipara','Gurudaspur','Lalpur','Singra','Naldanga'],
    'Bogura':           ['Sadar','Adamdighi','Dhunat','Dhupchanchia','Gabtali','Kahaloo','Nandigram','Sariakandi','Shajahanpur','Sherpur','Shibganj','Sonatola'],
    'Naogaon':          ['Sadar','Atrai','Badalgachhi','Dhamoirhat','Mahadebpur','Manda','Niamatpur','Patnitala','Porsha','Raninagar','Sapahar'],
    'Pabna':            ['Sadar','Atgharia','Bera','Bhangura','Chatmohar','Faridpur','Ishwardi','Santhia','Sujanagar'],
    'Sirajganj':        ['Sadar','Belkuchi','Chauhali','Kamarkhanda','Kazipur','Raiganj','Shahjadpur','Tarash','Ullapara'],
    'Khulna':           ['Sonadanga','Khalishpur','Khan Jahan Ali','Daulatpur','Kotwali','Labanchara','Arongghata','Batiaghata','Dacope','Dumuria','Dighalia','Koyra','Paikgachha','Phultala','Rupsa','Terokhada'],
    'Jessore':          ['Sadar','Abhaynagar','Bagherpara','Chaugachha','Jhikargachha','Keshabpur','Manirampur','Sharsha'],
    'Satkhira':         ['Sadar','Assasuni','Debhata','Kalaroa','Kaliganj','Shyamnagar','Tala'],
    'Bagerhat':         ['Sadar','Chitalmari','Fakirhat','Kachua','Mollahat','Mongla','Morrelganj','Rampal','Sarankhola'],
    'Barisal':          ['Sadar','Agailjhara','Babuganj','Bakerganj','Banaripara','Gaurnadi','Hizla','Mehendiganj','Muladi','Wazirpur'],
    'Patuakhali':       ['Sadar','Bauphal','Dashmina','Dumki','Galachipa','Kalapara','Mirzaganj','Rangabali'],
    'Bhola':            ['Sadar','Burhanuddin','Char Fasson','Daulatkhan','Lalmohan','Manpura','Tazumuddin'],
    'Rangpur':          ['Sadar','Badarganj','Gangachhara','Kaunia','Mithapukur','Pirgacha','Pirganj','Taraganj'],
    'Dinajpur':         ['Sadar','Birampur','Birganj','Biral','Bochaganj','Chirirbandar','Fulbari','Ghoraghat','Hakimpur','Kaharole','Khansama','Nawabganj','Parbatipur'],
    'Kurigram':         ['Sadar','Bhurungamari','Char Rajibpur','Chilmari','Nageshwari','Phulbari','Rajarhat','Rajibpur','Ulipur'],
    'Mymensingh':       ['Sadar','Bhaluka','Dhobaura','Fulbaria','Gaffargaon','Gauripur','Haluaghat','Ishwarganj','Muktagachha','Nandail','Phulpur','Trishal'],
    'Netrokona':        ['Sadar','Atpara','Barhatta','Durgapur','Khaliajuri','Kalmakanda','Kendua','Madan','Mohanganj','Purbadhala'],
    'Jamalpur':         ['Sadar','Baksiganj','Dewanganj','Islampur','Madarganj','Melandaha','Sarishabari']
};

/* ── Totals ── */
function getGrandTotal() {
    const subtotal = cart.reduce((s, i) => s + i.price * i.quantity, 0);
    return { subtotal, delivery: 0, total: subtotal };
}

function updateTotals() {
    const { subtotal, total } = getGrandTotal();
    const district = document.getElementById('customer-district').value;

    document.getElementById('checkout-subtotal').textContent = subtotal.toLocaleString();
    document.getElementById('checkout-total').textContent    = total.toLocaleString();
    document.getElementById('btn-total').textContent         = total.toLocaleString();

    const dispEl  = document.getElementById('delivery-charge-display');
    const badge   = document.getElementById('delivery-badge');
    const noteEl  = document.getElementById('delivery-note-text');
    const hintBox = document.getElementById('delivery-hint-box');

    dispEl.textContent = '৳0 FREE';
    dispEl.style.color = '#16a34a';
    badge.className    = 'delivery-badge bg-green-100 text-green-700';
    badge.innerHTML    = '<i class="fas fa-gift" style="font-size:9px;"></i> Free';
    noteEl.textContent = ' Free delivery to all districts across Bangladesh!';

    if (district) {
        hintBox.className = 'mt-2 rounded-lg px-3 py-2 text-xs font-semibold flex items-center gap-2 bg-green-50 text-green-700';
        hintBox.innerHTML = '<i class="fas fa-check-circle"></i> Free delivery to ' + district + '!';
    } else {
        hintBox.className = 'hidden';
    }

    updateBkashAmounts();
}

/* ── Thana population ── */
function populateThana(district) {
    const sel = document.getElementById('customer-upazila');
    sel.innerHTML = '';
    const thanas = THANA_DATA[district];
    if (!district || !thanas) {
        sel.innerHTML = '<option value="">-- Select District First --</option>';
        return;
    }
    sel.innerHTML = '<option value="">-- Select Thana/Upazila --</option>';
    thanas.forEach(t => {
        const opt = document.createElement('option');
        opt.value = t;
        opt.textContent = t;
        sel.appendChild(opt);
    });
}

/* ── bKash helpers ── */
function updateBkashAmounts() {
    const { total } = getGrandTotal();
    const half = Math.ceil(total / 2);
    document.getElementById('advance-amount').textContent       = '৳' + half.toLocaleString();
    document.getElementById('full-amount').textContent          = '৳' + total.toLocaleString();
    document.getElementById('bkash-amount-display').value =
        selectedBkashType === 'advance' ? half.toLocaleString() : total.toLocaleString();
}

function selectBkashAmount(type) {
    selectedBkashType = type;
    document.getElementById('btn-advance').classList.toggle('selected', type === 'advance');
    document.getElementById('btn-full').classList.toggle('selected', type === 'full');
    updateBkashAmounts();
}

function copyBkashNumber(btn) {
    navigator.clipboard.writeText(BKASH_NUMBER).then(() => {
        const orig = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-check" style="font-size:0.85rem;"></i>';
        setTimeout(() => { btn.innerHTML = orig; }, 1800);
    });
}

function toggleBkashPanel() {
    const isBkash = document.getElementById('pay-bkash').checked;
    const panel   = document.getElementById('bkash-panel');
    panel.classList.toggle('active', isBkash);
    document.querySelector('.cod-dot').style.display   = isBkash ? 'none'  : 'block';
    document.querySelector('.bkash-dot').style.display = isBkash ? 'block' : 'none';
    if (isBkash) updateBkashAmounts();
    syncSubmitButton();
}

/* ── Cart item removal ── */
function deleteItem(index) {
    cart.splice(index, 1);
    localStorage.setItem('aamerbazarCart', JSON.stringify(cart));
    renderCheckoutItems();
}

/* ── Render cart items ── */
function renderCheckoutItems() {
    const container = document.getElementById('checkout-items');
    if (!container) return;

    if (cart.length === 0) {
        container.innerHTML = `
            <div style="text-align:center;padding:24px 0;">
                <div style="width:52px;height:52px;background:#f3f4f6;border-radius:50%;display:flex;align-items:center;justify-content:center;margin:0 auto 10px;font-size:1.4rem;color:#d1d5db;">
                    <i class="fas fa-shopping-bag"></i>
                </div>
                <p style="color:#9ca3af;font-size:0.82rem;margin-bottom:6px;">Your cart is empty</p>
                <a href="index.html" style="color:#2E7D32;font-size:0.78rem;font-weight:600;">Continue Shopping →</a>
            </div>`;
        updateTotals();
        return;
    }

    container.innerHTML = '';
    cart.forEach((item, index) => {
        const itemTotal = item.price * item.quantity;
        container.insertAdjacentHTML('beforeend', `
            <div class="cart-item">
                <div style="width:54px;height:54px;border-radius:10px;overflow:hidden;flex-shrink:0;background:#f3f4f6;">
                    <img src="${item.image}" alt="${item.name}" style="width:100%;height:100%;object-fit:cover;">
                </div>
                <div style="flex:1;min-width:0;">
                    <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:6px;">
                        <h4 style="font-size:0.8rem;font-weight:600;color:#1B1B1B;line-height:1.3;flex:1;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;">${item.name}</h4>
                        <button onclick="deleteItem(${index})" title="Remove"
                            style="width:22px;height:22px;border-radius:50%;background:#fef2f2;border:none;color:#f87171;cursor:pointer;display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all 0.2s;font-size:9px;"
                            onmouseover="this.style.background='#ef4444';this.style.color='white';"
                            onmouseout="this.style.background='#fef2f2';this.style.color='#f87171';">
                            <i class="fas fa-times"></i>
                        </button>
                    </div>
                    ${item.variant ? `<p style="font-size:0.7rem;color:#9ca3af;margin-top:1px;">${item.variant}</p>` : ''}
                    <div style="display:flex;align-items:center;justify-content:space-between;margin-top:4px;">
                        <span style="font-size:0.72rem;color:#9ca3af;background:#f3f4f6;padding:1px 7px;border-radius:999px;">x${item.quantity}</span>
                        <span style="font-weight:700;color:#2E7D32;font-size:0.85rem;">৳${itemTotal.toLocaleString()}</span>
                    </div>
                </div>
            </div>
        `);
    });
    updateTotals();
}

/* ── Success panel ── */
function showSuccessPanel(od) {
    const dateStr = new Date(od.date).toLocaleString('en-BD', {
        year:'numeric', month:'short', day:'numeric', hour:'2-digit', minute:'2-digit'
    });

    document.getElementById('success-order-id').textContent  = od.order_id;
    document.getElementById('success-name').textContent      = od.customer_name;
    document.getElementById('success-phone').textContent     = od.phone;
    document.getElementById('success-district').textContent  = od.district;
    document.getElementById('success-upazila').textContent   = od.upazila;
    document.getElementById('success-address').textContent   = od.address;
    document.getElementById('success-items').textContent     = od.items;
    document.getElementById('success-payment').textContent   = od.payment_method;
    document.getElementById('success-date').textContent      = dateStr;
    document.getElementById('success-total').textContent     = Number(od.total).toLocaleString();
    document.getElementById('success-subtotal-label').textContent =
        '৳' + Number(od.subtotal).toLocaleString() + ' + Free Delivery';
    document.getElementById('success-payment-mode').textContent = od.payment_method;

    if (od.bkash_trxid && od.bkash_trxid !== 'N/A') {
        document.getElementById('success-bkash-box').style.display  = 'block';
        document.getElementById('success-bkash-type').textContent   =
            od.bkash_type === 'Advance' ? 'Advance (Half Payment)' : 'Full Payment';
        document.getElementById('success-bkash-to').textContent     = BKASH_NUMBER;
        document.getElementById('success-bkash-amount').textContent = '৳' + Number(od.bkash_amount).toLocaleString();
        document.getElementById('success-bkash-trxid').textContent  = od.bkash_trxid;
    } else {
        document.getElementById('success-bkash-box').style.display = 'none';
    }

    if (od.notes && od.notes !== 'N/A') {
        document.getElementById('success-notes').textContent        = od.notes;
        document.getElementById('success-notes-row').style.display = 'block';
    } else {
        document.getElementById('success-notes-row').style.display = 'none';
    }

    document.getElementById('form-section').style.display    = 'none';
    document.getElementById('success-section').style.display = 'block';
    document.getElementById('success-section').scrollIntoView({ behavior:'smooth', block:'start' });
}

function copyOrderId() {
    const id  = document.getElementById('success-order-id').textContent;
    const btn = document.querySelector('[onclick="copyOrderId()"]');
    navigator.clipboard.writeText(id).then(() => {
        btn.innerHTML = '<i class="fas fa-check text-sm"></i>';
        setTimeout(() => { btn.innerHTML = '<i class="fas fa-copy text-sm"></i>'; }, 1800);
    });
}

/* ── Form submission ── */
async function submitOrder(e) {
    e.preventDefault();

    const name       = document.getElementById('customer-name').value.trim();
    const phone      = document.getElementById('customer-phone').value.trim();
    const email      = document.getElementById('customer-email').value.trim();
    const district   = document.getElementById('customer-district').value;
    const upazila    = document.getElementById('customer-upazila').value;
    const address    = document.getElementById('customer-address').value.trim();
    const notes      = document.getElementById('order-notes').value.trim();
    const payment    = document.querySelector('input[name="payment"]:checked').value;
    const isBkash    = payment === 'bkash';
    const bkashTrxId = document.getElementById('bkash-trxid').value.trim().toUpperCase();

    if (cart.length === 0) {
        alert('Your cart is empty! Please add items before checkout.');
        window.location.href = 'index.html';
        return;
    }
    if (!name || !phone || !district || !upazila || !address) {
        alert('Please fill in all required fields (marked with *).');
        return;
    }
    if (!/^01[3-9]\d{8}$/.test(phone)) {
        alert('Please enter a valid Bangladeshi phone number (e.g. 01XXXXXXXXX).');
        document.getElementById('customer-phone').focus();
        return;
    }
    if (isBkash && !bkashTrxId) {
        alert('Please enter your bKash Transaction ID (TrxID).');
        document.getElementById('bkash-trxid').focus();
        return;
    }

    const subtotal       = cart.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const deliveryCharge = 0;
    const total          = subtotal + deliveryCharge;
    const bkashAmount    = selectedBkashType === 'advance' ? Math.ceil(total / 2) : total;

    const btn     = document.getElementById('submit-btn');
    const btnText = document.getElementById('btn-text');
    const btnLoad = document.getElementById('btn-loading');

    btn.disabled          = true;
    btnText.style.display = 'none';
    btnLoad.style.display = 'flex';

    const orderData = {
        order_id:       'AMB-' + Date.now(),
        date:           new Date().toISOString(),
        customer_name:  name,
        phone:          phone,
        email:          email || 'N/A',
        district:       district,
        upazila:        upazila,
        address:        address,
        payment_method: isBkash ? 'bKash' : 'Cash on Delivery',
        bkash_type:     isBkash ? (selectedBkashType === 'advance' ? 'Advance' : 'Full') : 'N/A',
        bkash_number:   isBkash ? BKASH_NUMBER : 'N/A',
        bkash_amount:   isBkash ? bkashAmount : 'N/A',
        bkash_trxid:    isBkash ? bkashTrxId  : 'N/A',
        notes:          notes || 'N/A',
        items:          cart.map(i => `${i.name}${i.variant ? ` (${i.variant})` : ''} x${i.quantity}`).join(', '),
        subtotal:       subtotal,
        delivery:       deliveryCharge,
        total:          total,
        status:         'Pending'
    };

    try {
        const payload = { data: orderData };
        const opts = {
            method:  'POST',
            headers: { 'Content-Type': 'application/json' },
            body:    JSON.stringify(payload)
        };

        const [res1, res2] = await Promise.all([
            fetch(SHEETDB_API_URL_1, opts),
            fetch(SHEETDB_API_URL_2, opts)
        ]);

        if (res1.ok && res2.ok) {
            localStorage.removeItem('aamerbazarCart');
            cart = [];
            showSuccessPanel(orderData);
        } else {
            throw new Error('Sheet submission failed');
        }
    } catch (err) {
        console.error('Order error:', err);
        alert('Error placing order. Please try again or contact us.');
    } finally {
        btn.disabled          = false;
        btnText.style.display = 'flex';
        btnLoad.style.display = 'none';
    }
}

/* ── Init ── */
document.addEventListener('DOMContentLoaded', () => {
    renderCheckoutItems();

    const districtSel = document.getElementById('customer-district');
    if (districtSel) {
        districtSel.addEventListener('change', () => {
            populateThana(districtSel.value);
            updateTotals();
        });
    }

    const form = document.getElementById('checkout-form');
    if (form) form.addEventListener('submit', submitOrder);

    syncSubmitButton();
});