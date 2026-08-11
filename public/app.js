// ============================================================
// RQSTORE
// SHOP RENT MANAGEMENT
// app.js
// ============================================================


// ============================================================
// DOM HELPERS
// ============================================================

const $ = (
    selector,
    root = document
) =>
    root.querySelector(selector);


const $$ = (
    selector,
    root = document
) =>
    Array.from(
        root.querySelectorAll(selector)
    );


// ============================================================
// API
// ============================================================

async function api(
    method,
    url,
    body = null
) {

    const options = {

        method,

        headers: {
            'Content-Type':
                'application/json'
        },

        credentials:
            'same-origin'

    };


    if (body) {

        options.body =
            JSON.stringify(body);

    }


    const response =
        await fetch(
            url,
            options
        );


    let data;


    try {

        data =
            await response.json();

    }
    catch {

        data = {};

    }


    if (!response.ok) {

        throw new Error(
            data.error ||
            'Request failed.'
        );

    }


    return data;

}


// ============================================================
// HTML ESCAPE
// ============================================================

function esc(value) {

    if (
        value === null ||
        value === undefined
    ) {

        return '';

    }


    return String(value)

        .replace(
            /&/g,
            '&amp;'
        )

        .replace(
            /</g,
            '&lt;'
        )

        .replace(
            />/g,
            '&gt;'
        )

        .replace(
            /"/g,
            '&quot;'
        )

        .replace(
            /'/g,
            '&#039;'
        );

}


// ============================================================
// MONEY
// ============================================================

function money(value) {

    const number =
        Number(value || 0);


    return number.toLocaleString(
        undefined,
        {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        }
    );

}


// ============================================================
// FLASH
// ============================================================

function flash(
    message,
    success = true
) {

    const el =
        $('#flash');


    if (!el) return;


    el.textContent =
        message;


    el.className =
        'flash ' +
        (
            success
                ? 'ok'
                : 'err'
        );


    el.hidden =
        false;


    clearTimeout(
        flash.timer
    );


    flash.timer =
        setTimeout(
            () => {

                el.hidden =
                    true;

            },
            4500
        );

}


// ============================================================
// VIEW CONTROL
// ============================================================

function showView(name) {

    $$('.view')
        .forEach(view => {

            view.classList.remove(
                'active'
            );

        });


    $$('.tab')
        .forEach(tab => {

            tab.classList.remove(
                'active'
            );

        });


    const view =
        $('#view-' + name);


    if (view) {

        view.classList.add(
            'active'
        );

    }


    const tab =
        $(
            `.tab[data-view="${name}"]`
        );


    if (tab) {

        tab.classList.add(
            'active'
        );

    }


    switch (name) {

        case 'shops':
            loadShops();
            break;

        case 'rent':
            loadRentPage();
            break;

        case 'search':
            break;

    }

}


// ============================================================
// TABS
// ============================================================

$$('.tab')
    .forEach(tab => {

        tab.addEventListener(
            'click',
            () => {

                showView(
                    tab.dataset.view
                );

            }
        );

    });


// ============================================================
// SESSION
// ============================================================

async function refreshSession() {

    try {

        const data =
            await api(
                'GET',
                '/api/session'
            );


        if (
            data.loggedIn &&
            data.user
        ) {

            $('#guest-tabs')
                .hidden = true;


            $('#auth-tabs')
                .hidden = false;


            $('#who')
                .hidden = false;


            $('#who-name')
                .textContent =
                `${data.user.name} · ID ${data.user.id_number}`;


            showView('shops');

        }
        else {

            $('#guest-tabs')
                .hidden = false;


            $('#auth-tabs')
                .hidden = true;


            $('#who')
                .hidden = true;


            showView('login');

        }

    }
    catch (err) {

        console.error(err);

        $('#guest-tabs')
            .hidden = false;

        $('#auth-tabs')
            .hidden = true;

        $('#who')
            .hidden = true;

        showView('login');

    }

}


// ============================================================
// SIGNUP
// ============================================================

$('#form-signup')
    .addEventListener(
        'submit',
        async e => {

            e.preventDefault();


            const form =
                e.target;


            const data =
                Object.fromEntries(
                    new FormData(form)
                );


            try {

                await api(
                    'POST',
                    '/api/signup',
                    data
                );


                flash(
                    'Account created successfully.'
                );


                form.reset();


                showView('login');

            }
            catch (err) {

                flash(
                    err.message,
                    false
                );

            }

        }
    );


// ============================================================
// LOGIN
// ============================================================

$('#form-login')
    .addEventListener(
        'submit',
        async e => {

            e.preventDefault();


            const form =
                e.target;


            const data =
                Object.fromEntries(
                    new FormData(form)
                );


            try {

                const result =
                    await api(
                        'POST',
                        '/api/login',
                        data
                    );


                form.reset();


                flash(
                    `Welcome ${result.user.name}`
                );


                await refreshSession();

            }
            catch (err) {

                flash(
                    err.message,
                    false
                );

            }

        }
    );


// ============================================================
// LOGOUT
// ============================================================

$('#btn-logout')
    .addEventListener(
        'click',
        async () => {

            try {

                await api(
                    'POST',
                    '/api/logout'
                );


                flash(
                    'Logged out.'
                );


                await refreshSession();

            }
            catch (err) {

                flash(
                    err.message,
                    false
                );

            }

        }
    );


// ============================================================
// ADD SHOP
// ============================================================

$('#form-shop')
    .addEventListener(
        'submit',
        async e => {

            e.preventDefault();


            const form =
                e.target;


            const data =
                Object.fromEntries(
                    new FormData(form)
                );


            try {

                await api(
                    'POST',
                    '/api/shops',
                    data
                );


                flash(
                    'Shop added successfully.'
                );


                form.reset();


                loadShops();

            }
            catch (err) {

                flash(
                    err.message,
                    false
                );

            }

        }
    );


// ============================================================
// LOAD SHOPS
// ============================================================

async function loadShops() {

    try {

        const {
            shops
        } =
            await api(
                'GET',
                '/api/shops'
            );


        const tbody =
            $('#table-shops tbody');


        tbody.innerHTML =
            shops
                .map(shop => `

                    <tr>

                        <td>
                            ${esc(shop.shop_name)}
                        </td>

                        <td class="num">
                            ${money(shop.rent_per_month)}
                        </td>

                        <td>
                            ${esc(shop.shopkeeper_name)}
                        </td>

                        <td>
                            ${esc(shop.shopkeeper_id)}
                        </td>

                        <td>
                            ${esc(shop.father_name)}
                        </td>

                        <td>
                            ${esc(shop.mobile)}
                        </td>

                    </tr>

                `)
                .join('');


    }
    catch (err) {

        flash(
            err.message,
            false
        );

    }

}


// ============================================================
// RENT PAGE
// ============================================================

async function loadRentPage() {

    try {

        const {
            shops
        } =
            await api(
                'GET',
                '/api/shops'
            );


        const select =
            $('#rent-shop');


        const current =
            select.value;


        select.innerHTML = `

            <option value="">
                Select shop
            </option>

            ${
                shops
                    .map(shop => `

                        <option
                            value="${shop.id}"
                            data-rent="${shop.rent_per_month}"
                        >
                            ${esc(shop.shop_name)}
                        </option>

                    `)
                    .join('')
            }

        `;


        if (current) {

            select.value =
                current;

        }


        const now =
            new Date();


        $('#rent-year').value =
            now.getFullYear();


        loadSelectedShopRent();

    }
    catch (err) {

        flash(
            err.message,
            false
        );

    }

}


// ============================================================
// SELECT SHOP
// ============================================================

$('#rent-shop')
    .addEventListener(
        'change',
        () => {

            loadSelectedShopRent();

        }
    );


// ============================================================
// SHOW RENT AMOUNT
// ============================================================

function updateRentDisplay() {

    const select =
        $('#rent-shop');


    const option =
        select.options[
            select.selectedIndex
        ];


    if (
        !option ||
        !option.dataset.rent
    ) {

        $('#rent-display')
            .value = '';

        return;

    }


    $('#rent-display')
        .value =
        money(
            option.dataset.rent
        );

}


// ============================================================
// RENT CALCULATION
// ============================================================

function recalcRent() {

    const select =
        $('#rent-shop');


    const option =
        select.options[
            select.selectedIndex
        ];


    const rent =
        Number(
            option?.dataset?.rent || 0
        );


    const paid =
        Number(
            $('input[name="paid_amount"]').value
        ) || 0;


    const remainder =
        Math.max(
            rent - paid,
            0
        );


    $('#rent-calculation')
        .textContent =
        `Remainder: ${money(remainder)}`;

}


// ============================================================
// LOAD SELECTED SHOP RENT HISTORY
// ============================================================

async function loadSelectedShopRent() {

    updateRentDisplay();

    recalcRent();


    const shopId =
        $('#rent-shop').value;


    if (!shopId) {

        $('#table-rent tbody')
            .innerHTML = '';

        return;

    }


    try {

        const data =
            await api(
                'GET',
                `/api/shops/${shopId}`
            );


        renderRentHistory(
            data.rent_payments,
            data.totals
        );


    }
    catch (err) {

        flash(
            err.message,
            false
        );

    }

}


// ============================================================
// PAID AMOUNT INPUT
// ============================================================

$('input[name="paid_amount"]')
    .addEventListener(
        'input',
        recalcRent
    );


// ============================================================
// RENT FORM
// ============================================================

$('#form-rent')
    .addEventListener(
        'submit',
        async e => {

            e.preventDefault();


            const form =
                e.target;


            const shopId =
                form.shop_id.value;


            if (!shopId) {

                flash(
                    'Please select a shop.',
                    false
                );

                return;

            }


            const data =
                Object.fromEntries(
                    new FormData(form)
                );


            delete data.shop_id;


            try {

                await api(
                    'POST',
                    `/api/shops/${shopId}/rent`,
                    data
                );


                flash(
                    'Monthly rent saved successfully.'
                );


                await loadSelectedShopRent();

            }
            catch (err) {

                flash(
                    err.message,
                    false
                );

            }

        }
    );


// ============================================================
// RENT HISTORY TABLE
// ============================================================

function renderRentHistory(
    payments,
    totals
) {

    $('#table-rent tbody')
        .innerHTML =

        payments
            .map(payment => `

                <tr>

                    <td>
                        ${esc(payment.month)}
                    </td>

                    <td>
                        ${esc(payment.year)}
                    </td>

                    <td class="num">
                        ${money(payment.rent_amount)}
                    </td>

                    <td class="num">
                        ${money(payment.paid_amount)}
                    </td>

                    <td class="num">
                        ${money(payment.remainder)}
                    </td>

                    <td>
                        ${esc(payment.entered_by_name || '')}
                    </td>

                </tr>

            `)
            .join('');


    $('#total-rent')
        .textContent =
        money(totals.total_rent);


    $('#total-paid')
        .textContent =
        money(totals.total_paid);


    $('#total-remainder')
        .textContent =
        money(totals.total_remainder);

}


// ============================================================
// SEARCH
// ============================================================

$('#form-search')
    .addEventListener(
        'submit',
        async e => {

            e.preventDefault();


            const q =
                new FormData(e.target)
                    .get('q') || '';


            try {

                const {
                    rows
                } =
                    await api(
                        'GET',
                        `/api/search?q=${encodeURIComponent(q)}`
                    );


                renderSearch(
                    rows
                );

            }
            catch (err) {

                flash(
                    err.message,
                    false
                );

            }

        }
    );


// ============================================================
// SEARCH RESULT GROUPING
// ============================================================

function renderSearch(rows) {

    const container =
        $('#search-results');


    if (!rows.length) {

        container.innerHTML = `

            <div class="card">

                No shops found.

            </div>

        `;

        return;

    }


    const shops =
        new Map();


    rows.forEach(row => {

        if (!shops.has(row.shop_id)) {

            shops.set(
                row.shop_id,
                {
                    shop: row,
                    payments: []
                }
            );

        }


        if (row.month) {

            shops
                .get(row.shop_id)
                .payments
                .push(row);

        }

    });


    container.innerHTML =
        Array.from(
            shops.values()
        )
        .map(data => {

            const shop =
                data.shop;


            const payments =
                data.payments;


            let totalRent = 0;
            let totalPaid = 0;
            let totalRemainder = 0;


            payments.forEach(payment => {

                totalRent +=
                    Number(
                        payment.rent_amount || 0
                    );


                totalPaid +=
                    Number(
                        payment.paid_amount || 0
                    );


                totalRemainder +=
                    Number(
                        payment.remainder || 0
                    );

            });


            return `

                <div class="search-shop card">

                    <h2>
                        ${esc(shop.shop_name)}
                    </h2>


                    <div class="shop-details">

                        <p>
                            <strong>
                                Rent / month:
                            </strong>

                            ${money(
                                shop.rent_per_month
                            )}
                        </p>


                        <p>
                            <strong>
                                Shopkeeper:
                            </strong>

                            ${esc(
                                shop.shopkeeper_name
                            )}
                        </p>


                        <p>
                            <strong>
                                ID:
                            </strong>

                            ${esc(
                                shop.shopkeeper_id
                            )}
                        </p>


                        <p>
                            <strong>
                                Father's name:
                            </strong>

                            ${esc(
                                shop.father_name
                            )}
                        </p>


                        <p>
                            <strong>
                                Mobile:
                            </strong>

                            ${esc(
                                shop.mobile
                            )}
                        </p>

                    </div>


                    <div class="table-wrap">

                        <table>

                            <thead>

                                <tr>

                                    <th>
                                        Month
                                    </th>

                                    <th>
                                        Year
                                    </th>

                                    <th>
                                        Rent
                                    </th>

                                    <th>
                                        Paid
                                    </th>

                                    <th>
                                        Remainder
                                    </th>

                                </tr>

                            </thead>


                            <tbody>

                                ${
                                    payments
                                        .map(payment => `

                                            <tr>

                                                <td>
                                                    ${esc(
                                                        payment.month
                                                    )}
                                                </td>

                                                <td>
                                                    ${esc(
                                                        payment.year
                                                    )}
                                                </td>

                                                <td class="num">
                                                    ${money(
                                                        payment.rent_amount
                                                    )}
                                                </td>

                                                <td class="num">
                                                    ${money(
                                                        payment.paid_amount
                                                    )}
                                                </td>

                                                <td class="num">
                                                    ${money(
                                                        payment.remainder
                                                    )}
                                                </td>

                                            </tr>

                                        `)
                                        .join('')
                                }

                            </tbody>

                        </table>

                    </div>


                    <div class="rent-total">

                        <strong>
                            Total Rent:
                        </strong>

                        ${money(totalRent)}


                        <strong>
                            Total Paid:
                        </strong>

                        ${money(totalPaid)}


                        <strong>
                            Total Remainder:
                        </strong>

                        ${money(totalRemainder)}

                    </div>

                </div>

            `;

        })
        .join('');

}


// ============================================================
// START
// ============================================================

async function initApp() {

    try {

        await refreshSession();

    }
    catch (err) {

        console.error(
            'Application startup error:',
            err
        );

        flash(
            'Cannot connect to server.',
            false
        );

    }

}


initApp();


// ============================================================
// REFRESH SESSION WHEN TAB BECOMES ACTIVE
// ============================================================

document.addEventListener(
    'visibilitychange',
    () => {

        if (
            document.visibilityState ===
            'visible'
        ) {

            refreshSession();

        }

    }
);