/* ═══════════════════════════════════════════════════
   CONFIG — both SheetDB endpoints
═══════════════════════════════════════════════════ */
const SHEETDB_URLS = [
    'https://sheetdb.io/api/v1/7fw8f4m3toc6n',
    'https://sheetdb.io/api/v1/jcikxc91c9fp5'
];
const PRIMARY_URL = SHEETDB_URLS[0];

let allOrders      = [];
let filteredOrders = [];

/* ── Toast ── */
function showToast(msg, type='success') {
    const t = document.getElementById('toast');
    document.getElementById('toast-msg').textContent = msg;
    document.getElementById('toast-icon').className = type==='success'
        ? 'fas fa-check-circle'
        : type==='partial' ? 'fas fa-exclamation-triangle' : 'fas fa-exclamation-circle';
    t.className = `show ${type}`;
    clearTimeout(t._t);
    t._t = setTimeout(()=>{ t.className=t.className.replace('show','').trim(); }, 3500);
}

/* ── CSS class helpers ── */
function getSelectClass(s){
    return ({Pending:'sel-pending',Processing:'sel-processing',Shipped:'sel-shipped',Delivered:'sel-delivered'})[s]||'sel-pending';
}
function getPayClass(p){
    return ({'Payment Pending':'pay-pending','Half Paid':'pay-half','Full Paid':'pay-full'})[p]||'pay-pending';
}
function payLabel(p){
    if(!p||p==='Payment Pending') return 'Pay Pending';
    return p;
}

/* ── Normalise pay_status from sheet (handles blank/null/unexpected values) ── */
function normPayStatus(raw) {
    if (!raw || raw.trim() === '' || raw === 'N/A') return 'Payment Pending';
    const v = raw.trim();
    if (v === 'Half Paid' || v === 'Full Paid' || v === 'Payment Pending') return v;
    return 'Payment Pending';
}

/* ── Compute remaining amount ── */
function computeRemaining(order) {
    const total = parseFloat(order.total) || 0;
    const ps    = normPayStatus(order.pay_status);
    if (ps === 'Full Paid')  return 0;
    if (ps === 'Half Paid') {
        const bt = order.bkash_type || '';
        const m  = bt.match(/৳([\d,]+)/);
        if (m) {
            const paid = parseFloat(m[1].replace(/,/g,'')) || 0;
            return Math.max(0, total - paid);
        }
        return Math.ceil(total / 2);
    }
    return total;
}

/* ── Build bkash_type string ── */
function buildBkashType(order, payStatus) {
    const total = parseFloat(order.total) || 0;
    const half  = Math.ceil(total / 2);
    if (payStatus === 'Payment Pending') return 'Advance(Payment Pending)';
    if (payStatus === 'Half Paid')       return `Advance(Halfpayment ৳${half.toLocaleString()})`;
    if (payStatus === 'Full Paid')       return `Advance(Fullpayment ৳${total.toLocaleString()})`;
    return order.bkash_type || '';
}

/* ── Live-update the Remaining cell in the table ── */
function updateRemainingCell(orderId) {
    const order = allOrders.find(o => o.order_id === orderId);
    if (!order) return;
    const cell = document.querySelector(`td[data-remaining="${orderId}"]`);
    if (!cell) return;
    const rem = computeRemaining(order);
    const ps  = normPayStatus(order.pay_status);
    if (rem === 0) {
        cell.innerHTML = `<span style="color:#065F46;font-weight:800;font-size:11px;">✓ CLEARED</span>`;
    } else {
        const c = ps==='Half Paid'?'#92400E':'#991B1B';
        cell.innerHTML = `<span style="color:${c};font-weight:800;font-size:11px;">৳${rem.toLocaleString()}</span>`;
    }
}

/* ════════════════════════════════════════════════════
   SHEETDB PATCH — sends to BOTH spreadsheets
   Fields sent per update type:
   • Order status  → { status }
   • Pay status    → { pay_status, bkash_type, remaining }
════════════════════════════════════════════════════ */
async function patchSheetDB(apiUrl, orderId, data) {
    const res = await fetch(`${apiUrl}/order_id/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return res;
}

/* ── Update ORDER STATUS → both sheets ── */
async function updateStatus(orderId, newStatus, selectEl) {
    const wrap = selectEl.closest('.sel-wrap');
    const sp   = wrap ? wrap.querySelector('.mini-spin') : null;
    selectEl.disabled = true;
    if (sp) sp.style.display = 'inline-block';

    const results = await Promise.allSettled(
        SHEETDB_URLS.map(u => patchSheetDB(u, orderId, { status: newStatus }))
    );
    const ok = results.filter(r => r.status==='fulfilled').length;

    if (ok > 0) {
        const o = allOrders.find(o => o.order_id===orderId);
        if (o) o.status = newStatus;
        selectEl.className = `status-select ${getSelectClass(newStatus)}`;
        updateStats();
        showToast(
            ok===SHEETDB_URLS.length ? `Order status → "${newStatus}"` : `Updated ${ok}/${SHEETDB_URLS.length} sheets`,
            ok===SHEETDB_URLS.length ? 'success' : 'partial'
        );
    } else {
        const o = allOrders.find(o => o.order_id===orderId);
        if (o) selectEl.value = o.status;
        showToast('Update failed. Try again.', 'error');
    }
    selectEl.disabled = false;
    if (sp) sp.style.display = 'none';
}

/* ── Update PAY STATUS → both sheets with pay_status + bkash_type + remaining ── */
async function updatePayStatus(orderId, newPayStatus, selectEl) {
    const wrap = selectEl.closest('.pay-wrap');
    const sp   = wrap ? wrap.querySelector('.mini-spin') : null;
    selectEl.disabled = true;
    if (sp) sp.style.display = 'inline-block';

    const order = allOrders.find(o => o.order_id===orderId) || {};
    const total = parseFloat(order.total) || 0;

    /* Build all three field values */
    const bkashTypeValue = buildBkashType(order, newPayStatus);
    let remaining = 0;
    if      (newPayStatus === 'Payment Pending') remaining = total;
    else if (newPayStatus === 'Half Paid')        remaining = Math.ceil(total / 2);
    else if (newPayStatus === 'Full Paid')        remaining = 0;

    /* Patch data — pay_status column is explicitly included */
    const patchData = {
        pay_status:  newPayStatus,
        bkash_type:  bkashTypeValue,
        remaining:   remaining
    };

    const results = await Promise.allSettled(
        SHEETDB_URLS.map(u => patchSheetDB(u, orderId, patchData))
    );
    const ok = results.filter(r => r.status==='fulfilled').length;

    if (ok > 0) {
        /* Update local cache */
        if (order.order_id) {
            order.pay_status = newPayStatus;
            order.bkash_type = bkashTypeValue;
            order.remaining  = remaining;
        }
        selectEl.className = `pay-select ${getPayClass(newPayStatus)}`;
        updateRemainingCell(orderId);
        updateStats();

        /* Live-patch open bill modal if same order */
        const badge = document.getElementById('modal-pay-badge');
        if (badge && badge.dataset.orderId === orderId) {
            badge.textContent  = newPayStatus.toUpperCase();
            badge.style.background = newPayStatus==='Full Paid'?'#000':newPayStatus==='Half Paid'?'#555':'#888';
        }
        const btVal = document.getElementById('modal-bkash-type-val');
        if (btVal && btVal.dataset.orderId === orderId) {
            btVal.textContent = bkashTypeValue;
        }
        const remBar = document.getElementById('modal-rem-bar');
        if (remBar && remBar.dataset.orderId === orderId) {
            const rs = remaining===0 ? '৳0 (CLEARED)' : '৳'+remaining.toLocaleString();
            remBar.innerHTML = `
                <span style="font-size:10px;font-weight:900;letter-spacing:1.5px;">${remaining===0?'✓ PAYMENT CLEARED':'⚡ REMAINING DUE'}</span>
                <span style="font-size:14px;font-weight:900;">${rs}</span>`;
            remBar.style.background = remaining===0?'#d1fae5':'#fef3c7';
            remBar.style.color      = remaining===0?'#065F46':'#92400E';
            remBar.style.borderColor= remaining===0?'#6ee7b7':'#fcd34d';
        }

        showToast(
            ok===SHEETDB_URLS.length
                ? `Pay status → "${newPayStatus}" saved to both sheets`
                : `Updated ${ok}/${SHEETDB_URLS.length} sheets`,
            ok===SHEETDB_URLS.length ? 'success' : 'partial'
        );
    } else {
        if (order.order_id) selectEl.value = normPayStatus(order.pay_status);
        showToast('Pay status update failed.', 'error');
    }
    selectEl.disabled = false;
    if (sp) sp.style.display = 'none';
}

/* ── Stats ── */
function updateStats() {
    const total      = allOrders.length;
    const pending    = allOrders.filter(o => o.status==='Pending').length;
    const confirmed  = allOrders.filter(o => o.status==='Confirmed').length;
    const delivered  = allOrders.filter(o => o.status==='Delivered').length;
    const revenue    = allOrders.reduce((s,o) => s+(parseFloat(o.total)||0), 0);
    const bkash      = allOrders.filter(o => (o.payment_method||'').toLowerCase().includes('bkash')).length;
    const cod        = allOrders.filter(o => (o.payment_method||'').toLowerCase().includes('cash')).length;
    const payPending = allOrders.filter(o => normPayStatus(o.pay_status)==='Payment Pending').length;
    const dueTotal   = allOrders.reduce((s,o) => s+computeRemaining(o), 0);

    document.getElementById('total-orders').textContent      = total;
    document.getElementById('pending-orders').textContent    = pending;
    document.getElementById('confirmed-orders').textContent  = confirmed;
    document.getElementById('delivered-orders').textContent  = delivered;
    document.getElementById('total-revenue').textContent     = '৳'+revenue.toLocaleString();
    document.getElementById('bkash-orders').textContent      = bkash;
    document.getElementById('cod-orders').textContent        = cod;
    document.getElementById('pay-pending-count').textContent = payPending;
    document.getElementById('due-amount').textContent        = '৳'+dueTotal.toLocaleString();
    document.getElementById('order-count-badge').textContent = total;
}

/* ── Load orders ── */
async function loadOrders() {
    document.getElementById('loading').classList.remove('hidden');
    document.getElementById('empty-state').classList.add('hidden');
    document.getElementById('orders-table').classList.add('hidden');
    try {
        const res  = await fetch(PRIMARY_URL + '?limit=500');
        const data = await res.json();
        allOrders = data.sort((a,b) => new Date(b.date)-new Date(a.date));
        /* Normalise pay_status for every row from the sheet */
        allOrders.forEach(o => {
            o.pay_status = normPayStatus(o.pay_status);
        });
        filteredOrders = [...allOrders];
        renderOrders(filteredOrders);
        updateStats();
    } catch(err) {
        console.error(err);
        document.getElementById('empty-msg').textContent = 'Failed to load orders.';
        document.getElementById('empty-state').classList.remove('hidden');
    } finally {
        document.getElementById('loading').classList.add('hidden');
    }
}

/* ── Render table ── */
function renderOrders(orders) {
    const tbody = document.getElementById('orders-tbody');
    const empty = document.getElementById('empty-state');
    const table = document.getElementById('orders-table');
    tbody.innerHTML = '';

    if (!orders.length) {
        empty.classList.remove('hidden');
        table.classList.add('hidden');
        return;
    }
    empty.classList.add('hidden');
    table.classList.remove('hidden');

    orders.forEach((order, idx) => {
        const tr  = document.createElement('tr');
        tr.className = 'fade-in';
        tr.style.cssText = 'border-bottom:1px solid #f3f4f6;transition:background 0.15s;';
        tr.onmouseover = ()=>{ tr.style.background='#f9fafb'; };
        tr.onmouseout  = ()=>{ tr.style.background=''; };

        const curStatus = order.status || 'Pending';
        const curPay    = normPayStatus(order.pay_status);
        const sOpts     = ['Pending','Processing','Shipped','Delivered'];
        const pOpts     = ['Payment Pending','Half Paid','Full Paid'];
        const sHtml     = sOpts.map(s=>`<option value="${s}"${curStatus===s?' selected':''}>${s}</option>`).join('');
        const pHtml     = pOpts.map(p=>`<option value="${p}"${curPay===p?' selected':''}>${payLabel(p)}</option>`).join('');

        const isBkash   = (order.payment_method||'').toLowerCase().includes('bkash');
        const district  = order.district||order.city||'—';
        const itemsText = order.items||'—';
        const shortItems= itemsText.length>36 ? itemsText.slice(0,36)+'…' : itemsText;
        const dateStr   = order.date
            ? new Date(order.date).toLocaleDateString('en-BD',{day:'numeric',month:'short',year:'numeric'})
            : '—';

        const rem    = computeRemaining(order);
        const remClr = rem===0 ? '#065F46' : (curPay==='Half Paid'?'#92400E':'#991B1B');
        const remTxt = rem===0
            ? `<span style="color:#065F46;font-weight:800;font-size:11px;">✓ CLEARED</span>`
            : `<span style="color:${remClr};font-weight:800;font-size:11px;">৳${rem.toLocaleString()}</span>`;

        const oid = order.order_id || '';

        tr.innerHTML = `
        <td style="padding:10px 12px;font-size:11px;color:#9ca3af;font-weight:600;">${orders.length-idx}</td>
        <td style="padding:10px 12px;"><span style="font-size:11px;font-weight:800;color:#2E7D32;font-family:monospace;">${oid||'—'}</span></td>
        <td style="padding:10px 12px;font-size:12px;font-weight:600;color:#1f2937;">${order.customer_name||'—'}</td>
        <td style="padding:10px 12px;">
            <a href="tel:${order.phone}" style="font-size:11px;color:#6b7280;text-decoration:none;"
               onmouseover="this.style.color='#2E7D32'" onmouseout="this.style.color='#6b7280'">${order.phone||'—'}</a>
        </td>
        <td style="padding:10px 12px;font-size:11px;color:#6b7280;">${district}</td>
        <td style="padding:10px 12px;font-size:11px;color:#6b7280;max-width:140px;" title="${itemsText}">
            <span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${shortItems}</span>
        </td>
        <td style="padding:10px 12px;font-size:12px;font-weight:800;color:#111827;">৳${Number(order.total||0).toLocaleString()}</td>
        <td data-remaining="${oid}" style="padding:10px 12px;">${remTxt}</td>
        <td style="padding:10px 12px;">
            <span style="display:inline-flex;align-items:center;gap:4px;font-size:10px;font-weight:700;padding:3px 8px;border-radius:20px;${isBkash?'background:#fdf2f8;color:#be185d':'background:#fff7ed;color:#c2410c'}">
                <i class="fas ${isBkash?'fa-mobile-alt':'fa-money-bill-wave'}" style="font-size:8px;"></i>
                ${isBkash?'bKash':'COD'}
            </span>
        </td>
        <td style="padding:10px 12px;font-size:10px;color:#9ca3af;">${dateStr}</td>
        <td style="padding:10px 12px;">
            <div class="sel-wrap" style="display:flex;align-items:center;gap:5px;">
                <select class="status-select ${getSelectClass(curStatus)}"
                    onchange="updateStatus('${oid}',this.value,this)">${sHtml}</select>
                <div class="mini-spin"></div>
            </div>
        </td>
        <td style="padding:10px 12px;">
            <div class="pay-wrap" style="display:flex;align-items:center;gap:5px;">
                <select class="pay-select ${getPayClass(curPay)}"
                    onchange="updatePayStatus('${oid}',this.value,this)">${pHtml}</select>
                <div class="mini-spin"></div>
            </div>
        </td>
        <td style="padding:10px 12px;">
            <button onclick="viewOrderDetails('${oid}')"
                style="background:#000;color:#fff;border:none;border-radius:7px;padding:6px 12px;cursor:pointer;font-size:10px;font-weight:800;letter-spacing:1px;font-family:'Courier New',monospace;display:flex;align-items:center;gap:5px;"
                onmouseover="this.style.background='#222'" onmouseout="this.style.background='#000'">
                <i class="fas fa-receipt" style="font-size:9px;"></i> BILL
            </button>
        </td>`;
        tbody.appendChild(tr);
    });
}

/* ── Filter ── */
function filterOrders() {
    const sv  = document.getElementById('status-filter').value;
    const pv  = document.getElementById('payment-filter').value;
    const psv = document.getElementById('paystatus-filter').value;
    filteredOrders = allOrders.filter(o => {
        const ms  = sv==='all'  || (o.status||'Pending')===sv;
        const mp  = pv==='all'  || (o.payment_method||'')===pv;
        const mps = psv==='all' || normPayStatus(o.pay_status)===psv;
        return ms&&mp&&mps;
    });
    renderOrders(filteredOrders);
}

/* ── Search ── */
function searchOrders(mobile=false) {
    const q = document.getElementById(mobile?'search-input-mobile':'search-input').value.toLowerCase();
    renderOrders(q ? filteredOrders.filter(o =>
        (o.customer_name||'').toLowerCase().includes(q)||
        (o.order_id||'').toLowerCase().includes(q)||
        (o.phone||'').toLowerCase().includes(q)||
        (o.district||o.city||'').toLowerCase().includes(q)
    ) : filteredOrders);
}

/* ════════════════════════════════════════════════════
   B&W POS BILL MODAL
════════════════════════════════════════════════════ */
function viewOrderDetails(orderId) {
    const order = allOrders.find(o => o.order_id===orderId);
    if (!order) return;

    const isBkash = (order.payment_method||'').toLowerCase().includes('bkash');
    const curPay  = normPayStatus(order.pay_status);
    const rem     = computeRemaining(order);
    const remStr  = rem===0 ? '৳0 (CLEARED)' : '৳'+rem.toLocaleString();

    const payOpts   = ['Payment Pending','Half Paid','Full Paid'];
    const payOptHtml= payOpts.map(p=>`<option value="${p}"${curPay===p?' selected':''}>${payLabel(p)}</option>`).join('');
    const sOpts     = ['Pending','Processing','Shipped','Delivered'];
    const sOptHtml  = sOpts.map(s=>`<option value="${s}"${(order.status||'')===s?' selected':''}>${s}</option>`).join('');

    const dateStr = order.date
        ? new Date(order.date).toLocaleString('en-BD',{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'})
        : '—';

    const itemLines = (order.items||'').split(',').map(s=>s.trim()).filter(Boolean);
    const itemRowsHtml = itemLines.length
        ? itemLines.map((line,i)=>{
            const qm  = line.match(/x(\d+)$/i);
            const qty = qm?qm[1]:'1';
            const nm  = line.replace(/x\d+$/i,'').trim();
            return `<tr>
                <td style="padding:4px 0;font-size:11px;border-bottom:1px dashed #bbb;">${i+1}. ${nm}</td>
                <td style="padding:4px 0;font-size:11px;border-bottom:1px dashed #bbb;text-align:right;font-weight:800;">x${qty}</td>
            </tr>`;
        }).join('')
        : `<tr><td colspan="2" style="padding:8px 0;font-size:11px;color:#666;text-align:center;">No items</td></tr>`;

    const district = order.district||order.city||'—';
    const total    = Number(order.total||0).toLocaleString();
    const subtotal = Number(order.subtotal||order.total||0).toLocaleString();
    const delivery = (!order.delivery||order.delivery==0) ? 'FREE' : '৳'+Number(order.delivery).toLocaleString();

    document.getElementById('modal-content').innerHTML = `
    <div style="font-family:'Courier New',Courier,monospace;background:#fff;color:#000;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb;">

        <!-- HEADER -->
        <div style="background:#000;color:#fff;text-align:center;padding:16px 16px 12px;">
            <div style="font-size:18px;font-weight:900;letter-spacing:4px;">░ AAMERBAZAR ░</div>
            <div style="font-size:9px;letter-spacing:2.5px;margin-top:3px;opacity:0.7;text-transform:uppercase;">Order Receipt</div>
        </div>
        <div style="border-top:2px dashed #000;"></div>

        <!-- ORDER ID -->
        <div style="padding:10px 16px;background:#f8f8f8;text-align:center;">
            <div style="font-size:9px;letter-spacing:2px;color:#555;text-transform:uppercase;margin-bottom:2px;">Order ID</div>
            <div style="font-size:16px;font-weight:900;letter-spacing:4px;">${order.order_id||'—'}</div>
            <div style="font-size:9px;color:#666;margin-top:3px;">${dateStr}</div>
        </div>
        <div style="border-top:2px solid #000;"></div>

        <!-- CUSTOMER -->
        <div style="padding:10px 16px;">
            <div style="font-size:8px;font-weight:900;letter-spacing:2px;text-transform:uppercase;border-bottom:1.5px solid #000;padding-bottom:4px;margin-bottom:8px;">CUSTOMER INFO</div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <tr><td style="width:70px;padding:2px 0;color:#444;">NAME</td><td style="padding:2px 0;font-weight:800;">${order.customer_name||'—'}</td></tr>
                <tr><td style="padding:2px 0;color:#444;">PHONE</td><td style="padding:2px 0;font-weight:800;">${order.phone||'—'}</td></tr>
                ${order.email&&order.email!=='N/A'?`<tr><td style="padding:2px 0;color:#444;">EMAIL</td><td style="padding:2px 0;">${order.email}</td></tr>`:''}
                <tr><td style="padding:2px 0;color:#444;">DISTRICT</td><td style="padding:2px 0;font-weight:800;">${district}</td></tr>
                ${order.upazila&&order.upazila!=='N/A'?`<tr><td style="padding:2px 0;color:#444;">THANA</td><td style="padding:2px 0;">${order.upazila}</td></tr>`:''}
                <tr><td style="padding:2px 0;color:#444;vertical-align:top;">ADDRESS</td><td style="padding:2px 0;line-height:1.5;">${order.address||'—'}</td></tr>
            </table>
        </div>
        <div style="border-top:2px dashed #000;"></div>

        <!-- ITEMS -->
        <div style="padding:10px 16px;">
            <div style="font-size:8px;font-weight:900;letter-spacing:2px;text-transform:uppercase;border-bottom:1.5px solid #000;padding-bottom:4px;margin-bottom:8px;">ITEMS ORDERED</div>
            <table style="width:100%;border-collapse:collapse;">
                <thead><tr>
                    <th style="font-size:8px;text-align:left;padding-bottom:5px;letter-spacing:1.5px;font-weight:900;text-transform:uppercase;">DESCRIPTION</th>
                    <th style="font-size:8px;text-align:right;padding-bottom:5px;letter-spacing:1.5px;font-weight:900;text-transform:uppercase;">QTY</th>
                </tr></thead>
                <tbody>${itemRowsHtml}</tbody>
            </table>
        </div>
        <div style="border-top:2px dashed #000;"></div>

        <!-- TOTALS -->
        <div style="padding:10px 16px;">
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <tr><td style="padding:3px 0;color:#555;">Subtotal</td><td style="padding:3px 0;text-align:right;">৳${subtotal}</td></tr>
                <tr><td style="padding:3px 0;color:#555;">Delivery</td><td style="padding:3px 0;text-align:right;font-weight:700;">${delivery}</td></tr>
            </table>
            <div style="background:#000;color:#fff;margin-top:8px;padding:10px 12px;display:flex;justify-content:space-between;align-items:center;">
                <span style="font-size:11px;font-weight:900;letter-spacing:2px;">GRAND TOTAL</span>
                <span style="font-size:17px;font-weight:900;">৳${total}</span>
            </div>
            <!-- Remaining bar — live-patchable -->
            <div id="modal-rem-bar" data-order-id="${order.order_id}"
                style="margin-top:5px;padding:8px 12px;display:flex;justify-content:space-between;align-items:center;border:1.5px solid ${rem===0?'#6ee7b7':'#fcd34d'};background:${rem===0?'#d1fae5':'#fef3c7'};color:${rem===0?'#065F46':'#92400E'};">
                <span style="font-size:10px;font-weight:900;letter-spacing:1.5px;">${rem===0?'✓ PAYMENT CLEARED':'⚡ REMAINING DUE'}</span>
                <span style="font-size:14px;font-weight:900;">${remStr}</span>
            </div>
        </div>
        <div style="border-top:2px dashed #000;"></div>

        <!-- PAYMENT DETAILS -->
        <div style="padding:10px 16px;">
            <div style="font-size:8px;font-weight:900;letter-spacing:2px;text-transform:uppercase;border-bottom:1.5px solid #000;padding-bottom:4px;margin-bottom:8px;">PAYMENT DETAILS</div>
            <table style="width:100%;border-collapse:collapse;font-size:11px;">
                <tr>
                    <td style="width:78px;padding:2px 0;color:#444;vertical-align:top;">METHOD</td>
                    <td style="padding:2px 0;font-weight:900;">${order.payment_method||'—'}</td>
                </tr>
                <tr>
                    <td style="padding:2px 0;color:#444;vertical-align:middle;">PAY STATUS</td>
                    <td style="padding:3px 0;">
                        <span id="modal-pay-badge" data-order-id="${order.order_id}"
                            style="background:${curPay==='Full Paid'?'#000':curPay==='Half Paid'?'#555':'#888'};color:#fff;font-size:8px;font-weight:900;letter-spacing:1.5px;padding:3px 9px;display:inline-block;">
                            ${curPay.toUpperCase()}
                        </span>
                    </td>
                </tr>
                ${order.bkash_type&&order.bkash_type!=='N/A'?`
                <tr>
                    <td style="padding:2px 0;color:#444;vertical-align:top;">TYPE</td>
                    <td id="modal-bkash-type-val" data-order-id="${order.order_id}" style="padding:2px 0;font-weight:700;">${order.bkash_type}</td>
                </tr>`:''}
                ${isBkash&&order.bkash_number&&order.bkash_number!=='N/A'?`
                <tr><td style="padding:2px 0;color:#444;">SENT TO</td><td style="padding:2px 0;font-weight:700;">${order.bkash_number}</td></tr>`:''}
                ${isBkash&&order.bkash_amount&&order.bkash_amount!=='N/A'?`
                <tr><td style="padding:2px 0;color:#444;">PAID</td><td style="padding:2px 0;font-weight:900;">৳${Number(order.bkash_amount).toLocaleString()}</td></tr>`:''}
                ${isBkash&&order.bkash_trxid&&order.bkash_trxid!=='N/A'?`
                <tr><td style="padding:2px 0;color:#444;">TRX ID</td><td style="padding:2px 0;font-weight:900;letter-spacing:2px;">${order.bkash_trxid}</td></tr>`:''}
            </table>
        </div>

        ${order.notes&&order.notes!=='N/A'?`
        <div style="border-top:2px dashed #000;"></div>
        <div style="padding:10px 16px;">
            <div style="font-size:8px;font-weight:900;letter-spacing:2px;text-transform:uppercase;border-bottom:1.5px solid #000;padding-bottom:4px;margin-bottom:6px;">NOTES</div>
            <div style="font-size:11px;line-height:1.5;">${order.notes}</div>
        </div>`:''}

        <div style="border-top:2px dashed #000;"></div>

        <!-- ADMIN CONTROLS (screen only) -->
        <div class="no-print" style="padding:12px 16px;background:#f8f8f8;">
            <div style="font-size:8px;font-weight:900;letter-spacing:2px;text-transform:uppercase;border-bottom:1px solid #ccc;padding-bottom:6px;margin-bottom:10px;color:#444;">ADMIN CONTROLS</div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
                <div>
                    <div style="font-size:8px;color:#777;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px;">Order Status</div>
                    <div class="sel-wrap" style="display:flex;align-items:center;gap:6px;">
                        <select class="status-select ${getSelectClass(order.status||'Pending')}"
                            onchange="updateStatus('${order.order_id}',this.value,this);this.className='status-select '+getSelectClass(this.value);"
                        >${sOptHtml}</select>
                        <div class="mini-spin"></div>
                    </div>
                </div>
                <div>
                    <div style="font-size:8px;color:#777;letter-spacing:1px;text-transform:uppercase;margin-bottom:4px;">Pay Status</div>
                    <div class="pay-wrap" style="display:flex;align-items:center;gap:6px;">
                        <select class="pay-select ${getPayClass(curPay)}"
                            onchange="updatePayStatus('${order.order_id}',this.value,this);this.className='pay-select '+getPayClass(this.value);"
                        >${payOptHtml}</select>
                        <div class="mini-spin"></div>
                    </div>
                </div>
            </div>
        </div>
        <div style="border-top:2px dashed #000;"></div>

        <!-- FOOTER -->
        <div style="padding:12px 16px 10px;text-align:center;background:#000;color:#fff;">
            <div style="font-size:10px;letter-spacing:1.5px;opacity:0.85;">স্বাদ ও মানের সর্বোচ্চ আস্থায়</div>
            <div style="font-size:8px;opacity:0.55;margin-top:3px;letter-spacing:1px;">+8801818-174883 · AAMERBAZAR</div>
            <div style="margin-top:5px;font-size:8px;opacity:0.4;letter-spacing:1.5px;">${'*'.repeat(34)}</div>
            <div style="font-size:9px;opacity:0.7;margin-top:4px;letter-spacing:1px;font-weight:700;">THANK YOU FOR YOUR ORDER!</div>
        </div>

        <!-- ACTION BUTTONS -->
        <div class="no-print" style="padding:10px 16px;display:flex;gap:8px;justify-content:center;background:#f1f5f9;border-top:1px solid #e5e7eb;">
            <button onclick="window.print()"
                style="background:#000;color:#fff;border:none;border-radius:6px;padding:8px 16px;cursor:pointer;font-size:11px;font-weight:900;letter-spacing:1.5px;display:flex;align-items:center;gap:6px;font-family:'Courier New',monospace;"
                onmouseover="this.style.background='#333'" onmouseout="this.style.background='#000'">
                <i class="fas fa-print"></i> PRINT
            </button>
            <button onclick="copyOrderIdFromModal('${order.order_id}')"
                style="background:#f3f4f6;color:#374151;border:1.5px solid #d1d5db;border-radius:6px;padding:8px 14px;cursor:pointer;font-size:11px;font-weight:900;letter-spacing:1px;display:flex;align-items:center;gap:6px;font-family:'Courier New',monospace;"
                onmouseover="this.style.background='#e5e7eb'" onmouseout="this.style.background='#f3f4f6'">
                <i class="fas fa-copy"></i> COPY ID
            </button>
            <button onclick="closeModal()"
                style="background:#fee2e2;color:#991b1b;border:none;border-radius:6px;padding:8px 14px;cursor:pointer;font-size:11px;font-weight:900;letter-spacing:1px;font-family:'Courier New',monospace;"
                onmouseover="this.style.background='#fecaca'" onmouseout="this.style.background='#fee2e2'">
                CLOSE
            </button>
        </div>
    </div>`;

    const modal = document.getElementById('order-modal');
    modal.style.display = 'flex';
}

function closeModal() {
    document.getElementById('order-modal').style.display = 'none';
}

function copyOrderIdFromModal(id) {
    navigator.clipboard.writeText(id).then(()=>showToast('Order ID copied!','success'));
}

/* ── Export CSV ── */
function exportOrders() {
    const headers = ['Order ID','Date','Customer','Phone','Email','District','Upazila','Address','Items','Subtotal','Delivery','Total','Remaining','Payment','Pay Status','bKash Type','bKash TrxID','Notes','Status'];
    const rows = allOrders.map(o=>[
        o.order_id, o.date, o.customer_name, o.phone, o.email||'',
        o.district||o.city||'', o.upazila||'', o.address||'',
        `"${(o.items||'').replace(/"/g,'""')}"`,
        o.subtotal||'', o.delivery||'0', o.total||'',
        computeRemaining(o),
        o.payment_method||'', normPayStatus(o.pay_status),
        o.bkash_type||'', o.bkash_trxid||'',
        `"${(o.notes||'').replace(/"/g,'""')}"`, o.status||''
    ].join(','));
    const csv  = [headers.join(','), ...rows].join('\n');
    const blob = new Blob(['\uFEFF'+csv],{type:'text/csv;charset=utf-8;'});
    const url  = URL.createObjectURL(blob);
    const a    = Object.assign(document.createElement('a'),{href:url,download:`aamerbazar-orders-${new Date().toISOString().slice(0,10)}.csv`});
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('CSV exported!','success');
}

/* ── Init ── */
loadOrders();
setInterval(loadOrders, 120000);