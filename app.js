
// 🔧 你要改這裡

const CLIENT_ID = "1060578452489-sn0qrd3hq71ctm7flrqur3n2ohk2rth0.apps.googleusercontent.com";
const SPREADSHEET_ID = "1KdHDIvXNbsNhuiapRAlSgxjlgVn2KNcO4NeBPqda3s8";

const DISCOVERY_DOCS = ["https://sheets.googleapis.com/$discovery/rest?version=v4"];
const SCOPES = "https://www.googleapis.com/auth/spreadsheets";

let tokenClient;
let allData = [];
let chart;

// 初始化
function gapiLoaded() {
  gapi.load("client", initGapi);
}

async function initGapi() {
  await gapi.client.init({
    discoveryDocs: DISCOVERY_DOCS,
  });
}

// 登入
document.getElementById("loginBtn").onclick = () => {
  tokenClient = google.accounts.oauth2.initTokenClient({
    client_id: CLIENT_ID,
    scope: SCOPES,
    callback: async () => {
      await loadCategories();
      await loadRecords();
    },
  });

  tokenClient.requestAccessToken();
};

// 載入欄位
async function loadCategories() {
  const res = await gapi.client.sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "欄位表!A2:C",
  });

  const rows = res.result.values;

  const category = document.getElementById("category");
  const payment = document.getElementById("payment");

  category.innerHTML = "";
  payment.innerHTML = "";

  rows.forEach(r => {
    if (r[1]) category.innerHTML += `<option>${r[1]}</option>`;
    if (r[2]) payment.innerHTML += `<option>${r[2]}</option>`;
  });
}

// 新增
async function addRecord() {
  const data = [
    Date.now(),
    document.getElementById("date").value,
    document.getElementById("type").value,
    document.getElementById("category").value,
    document.getElementById("amount").value,
    document.getElementById("desc").value,
    document.getElementById("payment").value
  ];

  await gapi.client.sheets.spreadsheets.values.append({
    spreadsheetId: SPREADSHEET_ID,
    range: "記帳紀錄!A:G",
    valueInputOption: "USER_ENTERED",
    resource: { values: [data] },
  });

  loadRecords();
}

// 載入
async function loadRecords() {
  const res = await gapi.client.sheets.spreadsheets.values.get({
    spreadsheetId: SPREADSHEET_ID,
    range: "記帳紀錄!A2:G",
  });

  allData = res.result.values || [];

  initMonthFilter();
  render();
}

// 建立月份
function initMonthFilter() {
  const select = document.getElementById("monthFilter");

  const months = new Set();

  allData.forEach(r => {
    let d = new Date(r[1]);
    months.add(`${d.getFullYear()}-${d.getMonth() + 1}`);
  });

  select.innerHTML = `<option value="all">全部</option>`;

  [...months].sort().forEach(m => {
    select.innerHTML += `<option value="${m}">${m}</option>`;
  });
}

// render
function render() {
  const filter = document.getElementById("monthFilter").value;

  let income = 0;
  let expense = 0;

  const list = document.getElementById("recordList");
  list.innerHTML = "";

  let categoryMap = {};

  allData.forEach(r => {
    let d = new Date(r[1]);
    let key = `${d.getFullYear()}-${d.getMonth() + 1}`;

    if (filter !== "all" && key !== filter) return;

    let amount = Number(r[4]);

    if (r[2] === "收入") income += amount;
    else {
      expense += amount;
      categoryMap[r[3]] = (categoryMap[r[3]] || 0) + amount;
    }

    list.innerHTML += `<li>${r[1]}｜${r[3]}｜${r[4]}</li>`;
  });

  document.getElementById("income").textContent = income;
  document.getElementById("expense").textContent = expense;
  document.getElementById("balance").textContent = income - expense;

  drawChart(categoryMap);
}

// 圓餅圖
function drawChart(data) {
  const ctx = document.getElementById("pieChart");

  if (chart) chart.destroy();

  chart = new Chart(ctx, {
    type: "pie",
    data: {
      labels: Object.keys(data),
      datasets: [{
        data: Object.values(data)
      }]
    }
  });
}