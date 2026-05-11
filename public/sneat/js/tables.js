/* ============================================================
   tables.js – Tables page
============================================================ */

registerRoute('tables', function(container) {
  const desserts = [
    { dessert: 'Frozen Yogurt',       calories: 159, fat: 6.0, carbs: 24, protein: 4.0 },
    { dessert: 'Ice cream sandwich',  calories: 237, fat: 9.0, carbs: 37, protein: 4.3 },
    { dessert: 'Eclair',              calories: 262, fat: 16,  carbs: 23, protein: 6.0 },
    { dessert: 'Cupcake',             calories: 305, fat: 3.7, carbs: 67, protein: 4.3 },
    { dessert: 'Gingerbread',         calories: 356, fat: 16,  carbs: 49, protein: 3.9 },
    { dessert: 'Jelly bean',          calories: 375, fat: 0.0, carbs: 94, protein: 0.0 },
    { dessert: 'Lollipop',            calories: 392, fat: 0.2, carbs: 98, protein: 0.0 },
    { dessert: 'Honeycomb',           calories: 408, fat: 3.2, carbs: 87, protein: 6.5 },
    { dessert: 'Donut',               calories: 452, fat: 25,  carbs: 51, protein: 4.9 },
    { dessert: 'KitKat',              calories: 518, fat: 26,  carbs: 65, protein: 7.0 },
  ];

  function tableRows(items) {
    return items.map(r => `
      <tr>
        <td>${r.dessert}</td>
        <td class="text-center">${r.calories}</td>
        <td class="text-center">${r.fat}</td>
        <td class="text-center">${r.carbs}</td>
        <td class="text-center">${r.protein}</td>
      </tr>`).join('');
  }

  function tableHead() {
    return `
      <thead>
        <tr>
          <th>Desserts (100g Serving)</th>
          <th class="text-center">Calories</th>
          <th class="text-center">Fat (g)</th>
          <th class="text-center">Carbs (g)</th>
          <th class="text-center">Protein (g)</th>
        </tr>
      </thead>`;
  }

  container.innerHTML = `
    <div class="row">

      <!-- Basic Table -->
      <div class="col col-12">
        <div class="card table-section">
          <div class="card-header">
            <div class="card-title">Basic Table</div>
          </div>
          <div class="table-wrapper">
            <table>
              ${tableHead()}
              <tbody>${tableRows(desserts.slice(0, 5))}</tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Dark Theme Table -->
      <div class="col col-12">
        <div class="card table-section">
          <div class="card-header">
            <div>
              <div class="card-title">Theme – Dark</div>
              <div class="card-subtitle">Use <code>table-dark</code> class for dark theme.</div>
            </div>
          </div>
          <div class="table-wrapper">
            <table class="table-dark">
              ${tableHead()}
              <tbody>${tableRows(desserts.slice(0, 5))}</tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Dense Table -->
      <div class="col col-12">
        <div class="card table-section">
          <div class="card-header">
            <div>
              <div class="card-title">Density – Compact</div>
              <div class="card-subtitle">Use <code>table-dense</code> class for compact rows.</div>
            </div>
          </div>
          <div class="table-wrapper">
            <table class="table-dense">
              ${tableHead()}
              <tbody>${tableRows(desserts.slice(0, 5))}</tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Height / Scrollable -->
      <div class="col col-12">
        <div class="card table-section">
          <div class="card-header">
            <div>
              <div class="card-title">Height – Scrollable</div>
              <div class="card-subtitle">Set a fixed height to scroll through rows.</div>
            </div>
          </div>
          <div class="table-wrapper table-scrollable">
            <table>
              ${tableHead()}
              <tbody>${tableRows(desserts)}</tbody>
            </table>
          </div>
        </div>
      </div>

      <!-- Fixed Header -->
      <div class="col col-12">
        <div class="card table-section">
          <div class="card-header">
            <div>
              <div class="card-title">Fixed Header</div>
              <div class="card-subtitle">Header stays fixed while body scrolls.</div>
            </div>
          </div>
          <div class="table-wrapper table-scrollable" style="max-height:260px;">
            <table class="table-fixed-header">
              ${tableHead()}
              <tbody>${tableRows(desserts)}</tbody>
            </table>
          </div>
        </div>
      </div>

    </div>`;

  // Live search filter for basic table
  wireTableSearch();
});

function wireTableSearch() {
  // No search box needed for now – tables are static
}
