document.addEventListener('DOMContentLoaded', () => {
    let currentUser = JSON.parse(localStorage.getItem('user')) || null;

    function isAdmin() {
        if (!currentUser) return false;
        const role = String(currentUser.role || '').toLowerCase();
        return role === 'admin';
    }

    function updateAuthUI() {
        const userDisplay = document.getElementById('userDisplay');
        const authPage = document.getElementById('authPage');
        const appContainer = document.getElementById('appContainer');
        const shipmentsTableTitle = document.getElementById('shipmentsTableTitle');
        const roleNoticeBadge = document.getElementById('roleNoticeBadge');

        if (currentUser) {
            if (authPage) authPage.style.display = 'none';
            if (appContainer) appContainer.style.display = 'flex';
            
            const userRole = (currentUser.role || 'customer').toUpperCase();
            if (userDisplay) {
                userDisplay.innerHTML = `
                    <div style="font-weight: 600; color: #f8fafc;">${currentUser.name || currentUser.email}</div>
                    <div style="font-size: 0.75rem; color: #60a5fa; text-transform: uppercase; margin-top: 2px;">ROLE: ${userRole}</div>
                `;
            }

            const adminElements = document.querySelectorAll('.admin-only');
            adminElements.forEach(el => {
                el.style.display = isAdmin() ? '' : 'none';
            });

            if (shipmentsTableTitle) {
                shipmentsTableTitle.innerText = isAdmin() ? 'All Active System Shipments' : 'My Personal Shipments';
            }

            if (roleNoticeBadge) {
                roleNoticeBadge.innerText = isAdmin() ? 'Admin Control' : 'Customer View';
                roleNoticeBadge.className = `badge ${isAdmin() ? 'badge-info' : 'badge-warning'}`;
            }

            fetchDashboardStats();
            fetchShipments();
            fetchWarehouses();
        } else {
            if (authPage) authPage.style.display = 'flex';
            if (appContainer) appContainer.style.display = 'none';
            if (userDisplay) userDisplay.innerText = 'Not logged in';
        }
    }

    updateAuthUI();

    // Password Eye (Toggle Visibility) Injection
    const authPassword = document.getElementById('authPassword');
    if (authPassword && !document.getElementById('togglePasswordEye')) {
        const passwordWrapper = document.createElement('div');
        passwordWrapper.style.position = 'relative';
        passwordWrapper.style.display = 'flex';
        passwordWrapper.style.alignItems = 'center';

        authPassword.parentNode.insertBefore(passwordWrapper, authPassword);
        passwordWrapper.appendChild(authPassword);

        const toggleEyeBtn = document.createElement('button');
        toggleEyeBtn.type = 'button';
        toggleEyeBtn.id = 'togglePasswordEye';
        toggleEyeBtn.innerHTML = '👁️';
        toggleEyeBtn.style.cssText = `
            position: absolute;
            right: 10px;
            background: none;
            border: none;
            cursor: pointer;
            font-size: 1.1rem;
            color: #94a3b8;
            outline: none;
        `;

        passwordWrapper.appendChild(toggleEyeBtn);

        toggleEyeBtn.addEventListener('click', () => {
            const isPassword = authPassword.getAttribute('type') === 'password';
            authPassword.setAttribute('type', isPassword ? 'text' : 'password');
            toggleEyeBtn.innerHTML = isPassword ? '🙈' : '👁️';
        });
    }

    // Dynamic Role Selector Injection
    const authForm = document.getElementById('authForm');
    if (authForm && !document.getElementById('roleGroup')) {
        const roleGroup = document.createElement('div');
        roleGroup.id = 'roleGroup';
        roleGroup.className = 'form-group';
        roleGroup.style.display = 'none';
        roleGroup.innerHTML = `
            <label>Select Role</label>
            <div style="display: flex; gap: 1rem; margin-top: 0.25rem;">
                <label style="font-size: 0.9rem; color: #f8fafc; cursor: pointer; text-transform: none;">
                    <input type="radio" name="userRole" value="customer" checked> Customer
                </label>
                <label style="font-size: 0.9rem; color: #f8fafc; cursor: pointer; text-transform: none;">
                    <input type="radio" name="userRole" value="admin"> Administrator
                </label>
            </div>
        `;
        authForm.insertBefore(roleGroup, authForm.querySelector('button[type="submit"]'));
    }

    // Navigation Bar
    const navItems = document.querySelectorAll('.nav-item');
    const pageViews = document.querySelectorAll('.page-view');
    const titleHeading = document.getElementById('titleHeading');

    navItems.forEach(item => {
        item.addEventListener('click', () => {
            navItems.forEach(i => i.classList.remove('active'));
            pageViews.forEach(view => view.classList.remove('active'));

            item.classList.add('active');

            const pageId = item.getAttribute('data-page');
            const targetView = document.getElementById(pageId);
            if (targetView) targetView.classList.add('active');

            if (titleHeading) {
                titleHeading.innerText = item.innerText.replace(/^[^\s]+\s*/, '');
            }
        });
    });

    // Refresh Data Handler
    const refreshBtn = document.getElementById('refreshBtn');
    if (refreshBtn) {
        refreshBtn.addEventListener('click', () => {
            fetchDashboardStats();
            fetchShipments();
            fetchWarehouses();
        });
    }

    // Create Warehouse Form Handler
    const createWarehouseForm = document.getElementById('createWarehouseForm');
    if (createWarehouseForm) {
        createWarehouseForm.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (!isAdmin()) {
                alert('Permission Denied: Only Administrators can create warehouses.');
                return;
            }

            const newWarehouse = {
                name: document.getElementById('warehouseName').value.trim(),
                location: document.getElementById('warehouseLocation').value.trim(),
                capacity: parseInt(document.getElementById('warehouseCapacity').value, 10) || 1000
            };

            try {
                const res = await fetch('/api/warehouses', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newWarehouse)
                });

                if (res.ok) {
                    alert('Warehouse registered successfully!');
                    createWarehouseForm.reset();
                    fetchWarehouses();
                } else {
                    const err = await res.json();
                    alert(`Error: ${err.message || 'Failed to create warehouse'}`);
                }
            } catch (err) {
                console.error('Error creating warehouse:', err);
                alert('Server error while registering warehouse.');
            }
        });
    }

    // Create Quick Shipment
    const quickForm = document.getElementById('quickShipmentForm');
    if (quickForm) {
        quickForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            if (!isAdmin()) {
                alert('Permission Denied: Only Administrators can create shipments.');
                return;
            }

            const newShipment = {
                tracking_number: document.getElementById('quickTracking').value,
                sender_id: document.getElementById('senderId').value,
                receiver_name: document.getElementById('receiverName').value,
                receiver_address: document.getElementById('receiverAddress').value,
                warehouse_id: document.getElementById('warehouseId').value || null
            };

            try {
                const response = await fetch('/api/shipments', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(newShipment)
                });

                if (response.ok) {
                    alert('Shipment created successfully!');
                    quickForm.reset();
                    fetchDashboardStats();
                    fetchShipments();
                } else {
                    const error = await response.json();
                    alert(`Error: ${error.message || 'Failed to create shipment'}`);
                }
            } catch (err) {
                console.error('Error creating shipment:', err);
                alert('Server error creating shipment.');
            }
        });
    }

    // Status Modal Actions
    const cancelModalBtn = document.getElementById('cancelModalBtn');
    if (cancelModalBtn) cancelModalBtn.addEventListener('click', closeStatusModal);

    const saveStatusBtn = document.getElementById('saveStatusBtn');
    if (saveStatusBtn) {
        saveStatusBtn.addEventListener('click', async () => {
            if (!isAdmin()) {
                alert('Permission Denied.');
                return;
            }

            const id = document.getElementById('modalShipmentId').value;
            const status = document.getElementById('modalStatusSelect').value;
            const location = document.getElementById('modalLocationInput').value;

            try {
                const res = await fetch(`/api/shipments/${id}/status`, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ status, location })
                });

                if (res.ok) {
                    closeStatusModal();
                    fetchDashboardStats();
                    fetchShipments();
                    alert('Status updated successfully!');
                } else {
                    const err = await res.json();
                    alert(`Error: ${err.message || 'Failed to update'}`);
                }
            } catch (err) {
                console.error('Error saving status:', err);
            }
        });
    }

    const searchInput = document.getElementById('shipmentSearchInput');
    const statusSelect = document.getElementById('statusFilterSelect');

    if (searchInput) searchInput.addEventListener('input', renderFilteredShipments);
    if (statusSelect) statusSelect.addEventListener('change', renderFilteredShipments);

    // Authentication Handlers
    const openAuthBtn = document.getElementById('openAuthBtn');
    const toggleAuthMode = document.getElementById('toggleAuthMode');
    const authTitle = document.getElementById('authTitle');
    const authSubtitle = document.getElementById('authSubtitle');
    const authName = document.getElementById('authName');
    const nameGroup = document.getElementById('nameGroup');
    const authSubmitBtn = document.getElementById('authSubmitBtn');

    if (openAuthBtn) {
        openAuthBtn.addEventListener('click', () => {
            if (confirm('Log out of LogiTrack Pro?')) {
                localStorage.removeItem('user');
                currentUser = null;
                updateAuthUI();
            }
        });
    }

    if (toggleAuthMode) {
        toggleAuthMode.addEventListener('click', () => {
            const isRegistering = nameGroup.style.display !== 'none';
            const dynamicRoleGroup = document.getElementById('roleGroup');

            if (isRegistering) {
                nameGroup.style.display = 'none';
                if (dynamicRoleGroup) dynamicRoleGroup.style.display = 'none';
                authName.removeAttribute('required');
                authTitle.innerText = 'Welcome Back';
                if (authSubtitle) authSubtitle.innerText = 'Please sign in to access your dashboard';
                authSubmitBtn.innerText = 'Sign In to Workspace';
                toggleAuthMode.innerHTML = "Don't have an account? <strong>Register here</strong>";
            } else {
                nameGroup.style.display = 'block';
                if (dynamicRoleGroup) dynamicRoleGroup.style.display = 'block';
                authName.setAttribute('required', 'true');
                authTitle.innerText = 'Create Account';
                if (authSubtitle) authSubtitle.innerText = 'Register credentials to access LogiTrack Pro';
                authSubmitBtn.innerText = 'Complete Registration';
                toggleAuthMode.innerHTML = "Already have an account? <strong>Sign in here</strong>";
            }
        });
    }

    if (authForm) {
        authForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            
            const isRegistering = nameGroup.style.display !== 'none';
            const endpoint = isRegistering ? '/api/auth/register' : '/api/auth/login';

            const emailInput = document.getElementById('authEmail').value;
            const selectedRole = document.querySelector('input[name="userRole"]:checked')?.value || 'customer';
            const calculatedRole = (emailInput.toLowerCase().includes('admin') || selectedRole === 'admin') ? 'admin' : 'customer';

            const payload = {
                email: emailInput,
                password: document.getElementById('authPassword').value,
                ...(isRegistering && { name: authName.value, role: calculatedRole })
            };

            try {
                const res = await fetch(endpoint, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });

                const data = await res.json();

                if (res.ok) {
                    let userObj = data.user || data;
                    if (!userObj.role) userObj.role = calculatedRole;

                    if (!isRegistering) {
                        localStorage.setItem('user', JSON.stringify(userObj));
                        currentUser = userObj;
                        authForm.reset();
                        updateAuthUI();
                    } else {
                        alert(`Account registered as ${calculatedRole.toUpperCase()}! Please sign in.`);
                        authForm.reset();
                        toggleAuthMode.click();
                    }
                } else {
                    alert(`Error: ${data.message || 'Authentication failed'}`);
                }
            } catch (err) {
                console.error('Auth error:', err);
                alert('Server error during authentication.');
            }
        });
    }
});

let allShipments = [];
let currentlyRenderedShipments = [];

function isUserAdmin() {
    const user = JSON.parse(localStorage.getItem('user')) || {};
    return String(user.role || '').toLowerCase() === 'admin';
}

async function fetchDashboardStats() {
    try {
        const res = await fetch('/api/shipments');
        if (!res.ok) return;
        let shipments = await res.json();

        const user = JSON.parse(localStorage.getItem('user')) || {};
        
        if (!isUserAdmin() && user) {
            const userName = (user.name || '').toLowerCase();
            const userId = String(user.id || '');
            shipments = shipments.filter(s => {
                const receiver = (s.receiver_name || '').toLowerCase();
                const sender = String(s.sender_id || '').toLowerCase();
                return receiver.includes(userName) || sender === userId;
            });
        }

        document.getElementById('statTotal').innerText = shipments.length;
        document.getElementById('statPending').innerText = shipments.filter(s => (s.status || '').toLowerCase() === 'pending').length;
        document.getElementById('statDelivered').innerText = shipments.filter(s => (s.status || '').toLowerCase() === 'delivered').length;
    } catch (err) {
        console.error('Stats error:', err);
    }
}

function getBadgeClass(status) {
    if (!status) return 'badge-secondary';
    switch (status.toLowerCase()) {
        case 'delivered': return 'badge-success';
        case 'in_transit': case 'in transit': return 'badge-info';
        case 'pending': return 'badge-warning';
        case 'cancelled': return 'badge-danger';
        default: return 'badge-secondary';
    }
}

async function fetchShipments() {
    const tbody = document.getElementById('shipmentsTable');
    if (!tbody) return;

    try {
        const res = await fetch('/api/shipments');
        if (!res.ok) return;
        allShipments = await res.json();
        renderFilteredShipments();
    } catch (err) {
        console.error('Shipments error:', err);
    }
}

function renderFilteredShipments() {
    const tbody = document.getElementById('shipmentsTable');
    if (!tbody) return;

    const searchTerm = (document.getElementById('shipmentSearchInput')?.value || '').toLowerCase().trim();
    const selectedStatus = (document.getElementById('statusFilterSelect')?.value || 'ALL').toUpperCase();
    const currentUser = JSON.parse(localStorage.getItem('user')) || {};
    const adminMode = isUserAdmin();

    let roleFiltered = allShipments;
    if (!adminMode && currentUser) {
        const userName = (currentUser.name || '').toLowerCase();
        const userId = String(currentUser.id || '');
        
        roleFiltered = allShipments.filter(s => {
            const receiver = (s.receiver_name || '').toLowerCase();
            const sender = String(s.sender_id || '').toLowerCase();
            return (userName && receiver.includes(userName)) || sender === userId;
        });
    }

    currentlyRenderedShipments = roleFiltered.filter(s => {
        const statusMatch = selectedStatus === 'ALL' || (s.status && s.status.toUpperCase() === selectedStatus);
        const tracking = (s.tracking_number || s.tracking || '').toLowerCase();
        const receiver = (s.receiver_name || '').toLowerCase();
        const address = (s.receiver_address || '').toLowerCase();

        const textMatch = !searchTerm || tracking.includes(searchTerm) || receiver.includes(searchTerm) || address.includes(searchTerm);
        return statusMatch && textMatch;
    });

    const colSpan = adminMode ? 7 : 6;

    if (currentlyRenderedShipments.length === 0) {
        tbody.innerHTML = `<tr><td colspan="${colSpan}" style="text-align: center; color: #94a3b8;">No matching shipments found.</td></tr>`;
        return;
    }

    tbody.innerHTML = currentlyRenderedShipments.map(s => `
        <tr>
            <td><strong>${s.tracking_number || s.tracking || 'N/A'}</strong></td>
            <td>${s.sender_name || s.sender_id || 'N/A'}</td>
            <td>${s.receiver_name || 'N/A'}</td>
            <td>${s.receiver_address || 'N/A'}</td>
            <td>${s.warehouse_name || s.warehouse_id || 'N/A'}</td>
            <td><span class="badge ${getBadgeClass(s.status)}">${s.status || 'PENDING'}</span></td>
            ${adminMode ? `
                <td>
                    <button onclick="openStatusModal(${s.id}, '${s.status}')" style="padding: 0.25rem 0.5rem; background: #2563eb; color: white; border: none; border-radius: 4px; cursor: pointer;">
                        Update
                    </button>
                </td>
            ` : ''}
        </tr>
    `).join('');
}

async function fetchWarehouses() {
    const tbody = document.getElementById('warehousesTable');
    const badge = document.getElementById('warehouseCountBadge');
    if (!tbody) return;

    try {
        const res = await fetch('/api/warehouses');
        if (!res.ok) {
            tbody.innerHTML = '<tr><td colspan="5">Error loading warehouse data.</td></tr>';
            return;
        }

        const warehouses = await res.json();

        if (badge) {
            badge.innerText = `${warehouses.length} ${warehouses.length === 1 ? 'Facility' : 'Facilities'}`;
        }

        if (!warehouses || warehouses.length === 0) {
            tbody.innerHTML = '<tr><td colspan="5" style="text-align: center; color: #94a3b8;">No registered warehouses found.</td></tr>';
            return;
        }

        tbody.innerHTML = warehouses.map(w => `
            <tr>
                <td><strong>#${w.id || w.warehouse_id}</strong></td>
                <td><strong style="color: #f8fafc;">${w.name}</strong></td>
                <td>📍 ${w.location}</td>
                <td>${Number(w.capacity || 0).toLocaleString()} units</td>
                <td><span class="badge badge-success">ACTIVE</span></td>
            </tr>
        `).join('');
    } catch (err) {
        console.error('Warehouses error:', err);
    }
}

async function searchTracking() {
    const trackingNum = document.getElementById('trackInput').value.trim();
    const resultCard = document.getElementById('trackingResultCard');
    const trackHeader = document.getElementById('trackHeader');
    const trackDetails = document.getElementById('trackDetails');
    const trackBadge = document.getElementById('trackStatusBadge');
    const timelineContainer = document.getElementById('timelineContainer');

    if (!trackingNum) {
        alert('Please enter a valid tracking number!');
        return;
    }

    try {
        const res = await fetch(`/api/shipments/track/${trackingNum}`);
        if (!res.ok) {
            resultCard.style.display = 'block';
            trackHeader.innerText = `Tracking ID: ${trackingNum}`;
            trackDetails.innerText = 'No records found for this tracking code.';
            trackBadge.className = 'badge badge-secondary';
            trackBadge.innerText = 'NOT FOUND';
            timelineContainer.innerHTML = '<p style="color: #ef4444; font-size: 0.9rem;">No movement history registered.</p>';
            return;
        }

        const data = await res.json();
        resultCard.style.display = 'block';
        trackHeader.innerText = `Package: ${data.tracking_number || trackingNum}`;
        trackDetails.innerText = `Receiver: ${data.receiver_name || 'N/A'} | Destination: ${data.receiver_address || 'N/A'}`;
        
        trackBadge.className = `badge ${getBadgeClass(data.status)}`;
        trackBadge.innerText = (data.status || 'PENDING').toUpperCase();

        if (data.history && data.history.length > 0) {
            timelineContainer.innerHTML = data.history.map((item, index) => {
                const isLatest = index === 0;
                const borderAccent = isLatest ? '#2563eb' : '#334155';
                const dotColor = isLatest ? '#60a5fa' : '#64748b';

                return `
                    <div style="display: flex; gap: 1rem; position: relative;">
                        <div style="display: flex; flex-direction: column; align-items: center;">
                            <div style="width: 12px; height: 12px; border-radius: 50%; background: ${dotColor}; margin-top: 4px;"></div>
                            ${index !== data.history.length - 1 ? `<div style="width: 2px; flex: 1; background: #334155; margin-top: 4px;"></div>` : ''}
                        </div>
                        <div style="flex: 1; background: #1e293b; border-left: 3px solid ${borderAccent}; border-radius: 6px; padding: 0.85rem 1rem; margin-bottom: 0.5rem;">
                            <div style="display: flex; justify-content: space-between; align-items: center;">
                                <span class="badge ${getBadgeClass(item.status)}">${item.status || 'CHECKPOINT'}</span>
                                <span style="font-size: 0.75rem; color: #94a3b8;">${item.timestamp || 'N/A'}</span>
                            </div>
                            <div style="color: #f8fafc; font-weight: 500; margin-top: 0.5rem; font-size: 0.95rem;">
                                📍 Location: ${item.location || 'Processing Center'}
                            </div>
                        </div>
                    </div>
                `;
            }).join('');
        } else {
            timelineContainer.innerHTML = `<p style="color: #94a3b8;">No checkpoint updates recorded yet.</p>`;
        }
    } catch (err) {
        console.error('Tracking error:', err);
        alert('Failed to connect to backend service.');
    }
}

function openStatusModal(id, currentStatus) {
    if (!isUserAdmin()) return;
    document.getElementById('modalShipmentId').value = id;
    document.getElementById('modalStatusSelect').value = currentStatus || 'IN_TRANSIT';
    document.getElementById('modalLocationInput').value = '';
    document.getElementById('statusModal').style.display = 'flex';
}

function closeStatusModal() {
    document.getElementById('statusModal').style.display = 'none';
}

function exportShipmentsToCSV() {
    const exportData = currentlyRenderedShipments.length > 0 ? currentlyRenderedShipments : allShipments;

    if (!exportData || exportData.length === 0) {
        alert('No shipment data available to export!');
        return;
    }

    const headers = ['"Tracking Number"', '"Sender"', '"Receiver Name"', '"Destination"', '"Warehouse"', '"Status"'];
    
    const rows = exportData.map(s => [
        `"${String(s.tracking_number || s.tracking || '').replace(/"/g, '""')}"`,
        `"${String(s.sender_name || s.sender_id || '').replace(/"/g, '""')}"`,
        `"${String(s.receiver_name || '').replace(/"/g, '""')}"`,
        `"${String(s.receiver_address || '').replace(/"/g, '""')}"`,
        `"${String(s.warehouse_name || s.warehouse_id || '').replace(/"/g, '""')}"`,
        `"${String(s.status || '').replace(/"/g, '""')}"`
    ]);

    const csvString = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');

    const blob = new Blob([csvString], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Shipments_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}