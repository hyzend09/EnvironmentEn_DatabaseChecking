window.onload = () => {

    // ================= DOM ELEMENTS =================

    const mobileActionBox = document.getElementById("mobileActionBox");
    const actionIcon = document.getElementById("actionIcon");
    const actionTitle = document.getElementById("actionTitle");
    const actionText = document.getElementById("actionText");

    const tempValue = document.getElementById("tempValue");
    const humidValue = document.getElementById("humidValue");
    const dustValue = document.getElementById("dustValue");

    const tempCard = document.getElementById("tempCard");
    const humidCard = document.getElementById("humidCard");
    const dustCard = document.getElementById("dustCard");

    const tempLevel = document.getElementById("tempLevel");
    const humidLevel = document.getElementById("humidLevel");
    const dustLevel = document.getElementById("dustLevel");

    const tempProgress = document.getElementById("tempProgress");
    const humidProgress = document.getElementById("humidProgress");
    const dustProgress = document.getElementById("dustProgress");

    const tableBody = document.getElementById("historyTableBody");
    const historyCardList = document.getElementById("historyCardList");

    const statusBanner = document.getElementById("statusBanner");
    const statusIcon = document.getElementById("statusIcon");
    const mainStatus = document.getElementById("mainStatus");
    const mainNote = document.getElementById("mainNote");
    const lastUpdate = document.getElementById("lastUpdate");
    const topStatusBadge = document.getElementById("topStatusBadge");
    const liveClock = document.getElementById("liveClock");

    const maxTemp = document.getElementById("maxTemp");
    const minTemp = document.getElementById("minTemp");

    const maxHumid = document.getElementById("maxHumid");
    const minHumid = document.getElementById("minHumid");

    const maxDust = document.getElementById("maxDust");
    const minDust = document.getElementById("minDust");

    const dangerCount = document.getElementById("dangerCount");

    const summaryDate = document.getElementById("summaryDate");
    const summaryDatePicker = document.getElementById("summaryDatePicker");
    const summaryTodayBtn = document.getElementById("summaryTodayBtn");

    const firebaseConnection = document.getElementById("firebaseConnection");
    const firebaseConnectionText = document.getElementById("firebaseConnectionText");

    const firebaseStatus = document.getElementById("firebaseStatus");
    const gatewayStatus = document.getElementById("gatewayStatus");
    const nodeStatus = document.getElementById("nodeStatus");

    let allHistoryData = [];
let selectedSummaryDate = "";
let chartViewMode = "overview";
let currentLatestRecord = null;
let firebaseIsConnected = false;

    // ================= BASIC HELPERS =================

    function setText(element, value) {
        if (element) {
            element.innerText = value;
        }
    }

    function safeNumber(value) {
        const number = Number(value);
        return Number.isFinite(number) ? number : 0;
    }

    function limitPercent(value) {
        if (value < 0) return 0;
        if (value > 100) return 100;
        return value;
    }

    // ================= FIREBASE CONNECTION UI =================

    function updateFirebaseConnection(status) {
        if (!firebaseConnection || !firebaseConnectionText) return;

        firebaseConnection.classList.remove("connected", "disconnected", "checking");

        if (status === "connected") {
            firebaseConnection.classList.add("connected");
            firebaseConnectionText.innerText = "Firebase Connected";
        }

        else if (status === "disconnected") {
            firebaseConnection.classList.add("disconnected");
            firebaseConnectionText.innerText = "Firebase Disconnected";
        }

        else {
            firebaseConnection.classList.add("checking");
            firebaseConnectionText.innerText = "Checking Firebase...";
        }
    }

    // ================= TIME FORMAT =================

    function getTimeInMs(timestamp) {
        if (!timestamp) return 0;

        const timeNumber = Number(timestamp);

        return timeNumber < 1000000000000
            ? timeNumber * 1000
            : timeNumber;
    }

    function getDateInputKey(timestamp) {
        const timeInMs = getTimeInMs(timestamp);
        const date = new Date(timeInMs);

        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Ho_Chi_Minh",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(date);

        const year = parts.find(part => part.type === "year").value;
        const month = parts.find(part => part.type === "month").value;
        const day = parts.find(part => part.type === "day").value;

        return `${year}-${month}-${day}`;
    }

    function getTodayInputKey() {
        const now = new Date();

        const parts = new Intl.DateTimeFormat("en-CA", {
            timeZone: "Asia/Ho_Chi_Minh",
            year: "numeric",
            month: "2-digit",
            day: "2-digit"
        }).formatToParts(now);

        const year = parts.find(part => part.type === "year").value;
        const month = parts.find(part => part.type === "month").value;
        const day = parts.find(part => part.type === "day").value;

        return `${year}-${month}-${day}`;
    }

    function formatDateInputToVN(dateInput) {
        if (!dateInput) return "--";

        const [year, month, day] = dateInput.split("-");
        return `${day}/${month}/${year}`;
    }

    function formatTime(timestamp) {
        if (!timestamp) return "";

        const timeInMs = getTimeInMs(timestamp);

        return new Date(timeInMs).toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            hour12: false,
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    }

    function formatTimeShort(timestamp) {
        if (!timestamp) return "";

        const timeInMs = getTimeInMs(timestamp);

        return new Date(timeInMs).toLocaleTimeString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            hour12: false,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        });
    }

    function updateLiveClock() {
        const now = new Date();

        setText(liveClock, now.toLocaleString("vi-VN", {
            timeZone: "Asia/Ho_Chi_Minh",
            hour12: false,
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit"
        }));
    }

    function getDataByDate(dataList, dateInput) {
        return dataList.filter(item => {
            return getDateInputKey(item.timestamp) === dateInput;
        });
    }

    // Dùng cho chart ở chế độ bình thường:
    // Mỗi ngày chỉ còn 1 điểm, là giá trị trung bình của ngày đó.
    function getDailyAverageData(dataList) {
        const groups = {};

        dataList.forEach(item => {
            const dateKey = getDateInputKey(item.timestamp);

            if (!groups[dateKey]) {
                groups[dateKey] = {
                    dateKey: dateKey,
                    label: formatDateInputToVN(dateKey),
                    tempTotal: 0,
                    humidTotal: 0,
                    dustTotal: 0,
                    count: 0,
                    timestamp: item.timestamp
                };
            }

            groups[dateKey].tempTotal += safeNumber(item.nhiet_do);
            groups[dateKey].humidTotal += safeNumber(item.do_am);
            groups[dateKey].dustTotal += safeNumber(item.bui_min);
            groups[dateKey].count++;
        });

        return Object.values(groups)
            .map(day => {
                return {
                    timestamp: day.timestamp,
                    label: day.label,
                    nhiet_do: Number((day.tempTotal / day.count).toFixed(2)),
                    do_am: Number((day.humidTotal / day.count).toFixed(2)),
                    bui_min: Number((day.dustTotal / day.count).toFixed(2))
                };
            })
            .sort((a, b) => {
                return safeNumber(a.timestamp) - safeNumber(b.timestamp);
            });
    }

    // ================= SUMMARY DATE LOGIC =================

    function resetSummary(displayDateInput) {
        setText(summaryDate, formatDateInputToVN(displayDateInput));

        setText(maxTemp, "--°C");
        setText(minTemp, "--°C");

        setText(maxHumid, "--%");
        setText(minHumid, "--%");

        setText(maxDust, "--");
        setText(minDust, "--");

        setText(dangerCount, "0");
    }

    function updateTodaySummary(dataList, selectedDateInput, realtimeMode) {
        if (!dataList || dataList.length === 0) {
            resetSummary(selectedDateInput || getTodayInputKey());
            return;
        }

        let targetDateInput = selectedDateInput;
        let summaryData = [];

        if (realtimeMode) {
            const latest = dataList[dataList.length - 1];
            targetDateInput = getDateInputKey(latest.timestamp);
            summaryData = getDataByDate(dataList, targetDateInput);
        } else {
            summaryData = getDataByDate(dataList, targetDateInput);
        }

        if (summaryData.length === 0) {
            resetSummary(targetDateInput);
            return;
        }

        setText(summaryDate, formatDateInputToVN(targetDateInput));

        const tempValues = summaryData.map(item => safeNumber(item.nhiet_do));
        const humidValues = summaryData.map(item => safeNumber(item.do_am));
        const dustValues = summaryData.map(item => safeNumber(item.bui_min));

        setText(maxTemp, Math.max(...tempValues) + "°C");
        setText(minTemp, Math.min(...tempValues) + "°C");

        setText(maxHumid, Math.max(...humidValues) + "%");
        setText(minHumid, Math.min(...humidValues) + "%");

        setText(maxDust, Math.max(...dustValues));
        setText(minDust, Math.min(...dustValues));

        setText(dangerCount, "0");
    }

    // function getDisplayDataBySelectedDate(dataList) {
    //     if (!dataList || dataList.length === 0) {
    //         return {
    //             displayData: [],
    //             realtimeMode: true
    //         };
    //     }

    //     const todayInput = getTodayInputKey();

    //     if (!selectedSummaryDate) {
    //         selectedSummaryDate = todayInput;
    //     }

    //     // Chọn hôm nay hoặc đang ở trạng thái mặc định:
    //     // History log vẫn hiện realtime record thật.
    //     // Chart sẽ được đổi sang trung bình ngày ở hàm refreshDateFilteredSections().
    //     if (selectedSummaryDate === todayInput) {
    //         return {
    //             displayData: dataList,
    //             realtimeMode: true
    //         };
    //     }

    //     // Chọn ngày khác:
    //     // Summary, chart, history log lọc theo ngày đó.
    //     const selectedDateData = getDataByDate(dataList, selectedSummaryDate);

    //     return {
    //         displayData: selectedDateData,
    //         realtimeMode: false
    //     };
    // }

    function getDisplayDataBySelectedDate(dataList) {
    if (!dataList || dataList.length === 0) {
        return {
            displayData: [],
            chartData: [],
            realtimeMode: true
        };
    }

    const todayInput = getTodayInputKey();

    if (!selectedSummaryDate) {
        selectedSummaryDate = todayInput;
    }

    // Bấm nút Today: chart hiển thị trung bình từng ngày
    if (chartViewMode === "overview") {
        return {
            displayData: dataList,
            chartData: getDailyAverageData(dataList),
            realtimeMode: true
        };
    }

    // Chọn ngày trong date picker: chart hiển thị chi tiết ngày đó
    const selectedDateData = getDataByDate(dataList, selectedSummaryDate);

    return {
        displayData: selectedDateData,
        chartData: selectedDateData,
        realtimeMode: false
    };
}

    // function refreshDateFilteredSections() {
    //     const view = getDisplayDataBySelectedDate(allHistoryData);

    //     updateTodaySummary(
    //         allHistoryData,
    //         selectedSummaryDate,
    //         view.realtimeMode
    //     );

    //     let chartSourceData;

    //     if (view.realtimeMode) {
    //         // Chế độ bình thường / hôm nay:
    //         // Chart hiển thị trung bình từng ngày.
    //         chartSourceData = getDailyAverageData(allHistoryData);
    //     } else {
    //         // Chọn ngày cụ thể:
    //         // Chart hiển thị chi tiết các record trong ngày đó.
    //         chartSourceData = view.displayData;
    //     }

    //     updateChartsByData(chartSourceData);
    //     renderHistoryLog(view.displayData);
    // }

    // ================= SYSTEM HEALTH =================

    function refreshDateFilteredSections() {
    const view = getDisplayDataBySelectedDate(allHistoryData);

    updateTodaySummary(
        allHistoryData,
        selectedSummaryDate,
        view.realtimeMode
    );

    updateChartsByData(view.chartData);
    renderHistoryLog(view.displayData);
}

    function setHealthText(element, text, className) {
        if (!element) return;

        element.innerText = text;

        element.classList.remove(
            "health-online",
            "health-warning",
            "health-offline"
        );

        element.classList.add(className);
    }

    function getDataAgeInSeconds(timestamp) {
        if (!timestamp) return 999999;

        const timeInMs = getTimeInMs(timestamp);
        const now = Date.now();

        return Math.floor((now - timeInMs) / 1000);
    }

    function updateSystemHealth(isFirebaseConnected, latestData) {
        if (isFirebaseConnected) {
            setHealthText(firebaseStatus, "Connected", "health-online");
        } else {
            setHealthText(firebaseStatus, "Disconnected", "health-offline");
            setHealthText(gatewayStatus, "Offline", "health-offline");
            setHealthText(nodeStatus, "Inactive", "health-offline");
            return;
        }

        if (!latestData || !latestData.timestamp) {
            setHealthText(gatewayStatus, "No Data", "health-warning");
            setHealthText(nodeStatus, "No Data", "health-warning");
            return;
        }

        const ageSeconds = getDataAgeInSeconds(latestData.timestamp);

        if (ageSeconds <= 60) {
            setHealthText(gatewayStatus, "Online", "health-online");
            setHealthText(nodeStatus, "Active", "health-online");
        } else if (ageSeconds <= 180) {
            setHealthText(gatewayStatus, "Delayed", "health-warning");
            setHealthText(nodeStatus, "Waiting", "health-warning");
        } else {
            setHealthText(gatewayStatus, "Offline", "health-offline");
            setHealthText(nodeStatus, "Inactive", "health-offline");
        }
    }

    // ================= STATUS CHECK =================

    function updateMobileAction(status) {
        if (!mobileActionBox) return;

        mobileActionBox.classList.remove(
            "mobile-action-safe",
            "mobile-action-warning",
            "mobile-action-danger"
        );

        if (status === "Danger") {
            mobileActionBox.classList.add("mobile-action-danger");
            setText(actionIcon, "🚨");
            setText(actionTitle, "Danger detected");
            setText(actionText, "Check the environment immediately. Reduce dust, improve ventilation, or check humidity and temperature conditions.");
        }

        else if (status === "Warning") {
            mobileActionBox.classList.add("mobile-action-warning");
            setText(actionIcon, "⚠️");
            setText(actionTitle, "Attention needed");
            setText(actionText, "Some sensor values are outside the normal range. Keep monitoring the environment and prepare to take action.");
        }

        else {
            mobileActionBox.classList.add("mobile-action-safe");
            setText(actionIcon, "✅");
            setText(actionTitle, "Environment is safe");
            setText(actionText, "All sensor values are currently within the normal range. No action is needed right now.");
        }
    }

    function checkEnvironmentStatus(temp, humid, dust) {
        let status = "Safe";
        let note = "Normal";
        let rowClass = "row-safe";
        let statusClass = "status-badge status-badge-safe";
        let cardClass = "history-card-safe";
        let panelClass = "panel-safe";
        let icon = "✅";

        if (temp >= 40 || dust >= 70 || humid > 90) {
            status = "Danger";
            note = "Unsafe Environment";

            if (temp >= 40) note += " - Very High Temperature";
            if (dust >= 70) note += " - Very High Dust";
            if (humid > 90) note += " - Very High Humidity";

            rowClass = "row-danger";
            statusClass = "status-badge status-badge-danger";
            cardClass = "history-card-danger";
            panelClass = "panel-danger";
            icon = "🚨";
        }

        else if (
            temp >= 35 ||
            dust >= 50 ||
            humid < 30 ||
            humid > 60
        ) {
            status = "Warning";
            note = "Environmental Condition Needs Attention";

            if (temp >= 35) note += " - High Temperature";
            if (dust >= 50) note += " - High Dust";
            if (humid < 30) note += " - Low Humidity";
            if (humid > 60) note += " - High Humidity";

            rowClass = "row-warning";
            statusClass = "status-badge status-badge-warning";
            cardClass = "history-card-warning";
            panelClass = "panel-warning";
            icon = "⚠️";
        }

        return {
            status,
            note,
            rowClass,
            statusClass,
            cardClass,
            panelClass,
            icon
        };
    }

    function getSensorLevel(type, value) {
        if (type === "temp") {
            if (value >= 40) {
                return { level: "Danger", className: "level-danger", color: "#ef4444" };
            }

            if (value >= 35) {
                return { level: "Warning", className: "level-warning", color: "#facc15" };
            }

            return { level: "Safe", className: "level-safe", color: "#22c55e" };
        }

        if (type === "humid") {
            if (value > 90) {
                return { level: "Danger", className: "level-danger", color: "#ef4444" };
            }

            if (value < 30 || value > 60) {
                return { level: "Warning", className: "level-warning", color: "#facc15" };
            }

            return { level: "Safe", className: "level-safe", color: "#22c55e" };
        }

        if (type === "dust") {
            if (value >= 70) {
                return { level: "Danger", className: "level-danger", color: "#ef4444" };
            }

            if (value >= 50) {
                return { level: "Warning", className: "level-warning", color: "#facc15" };
            }

            return { level: "Safe", className: "level-safe", color: "#22c55e" };
        }

        return { level: "Safe", className: "level-safe", color: "#22c55e" };
    }

    function updateSensorCard(card, valueElement, levelElement, progressElement, type, value) {
        if (!card || !valueElement || !levelElement || !progressElement) return;

        const result = getSensorLevel(type, value);

        card.classList.remove("level-safe", "level-warning", "level-danger");
        card.classList.add(result.className);

        valueElement.style.color = result.color;
        levelElement.innerText = result.level;

        let percent = 0;

        if (type === "temp") {
            percent = limitPercent((value / 50) * 100);
        }

        if (type === "humid") {
            percent = limitPercent(value);
        }

        if (type === "dust") {
            percent = limitPercent(value);
        }

        progressElement.style.width = percent + "%";
    }

    function updateCurrentEnvironment(latest) {
        if (!latest) return;

        const latestTemp = safeNumber(latest.nhiet_do);
        const latestHumid = safeNumber(latest.do_am);
        const latestDust = safeNumber(latest.bui_min);

        const latestStatus = checkEnvironmentStatus(
            latestTemp,
            latestHumid,
            latestDust
        );

        if (statusBanner) {
            statusBanner.className = "status-panel " + latestStatus.panelClass;
        }

        setText(statusIcon, latestStatus.icon);
        setText(mainStatus, latestStatus.status.toUpperCase());
        setText(mainNote, latestStatus.note);

        updateMobileAction(latestStatus.status);

        if (topStatusBadge) {
            topStatusBadge.className = latestStatus.statusClass;
            topStatusBadge.innerText = latestStatus.status.toUpperCase();
        }

        setText(lastUpdate, formatTime(latest.timestamp));

        setText(tempValue, latestTemp + "°C");
        setText(humidValue, latestHumid + "%");
        setText(dustValue, latestDust);

        updateSensorCard(tempCard, tempValue, tempLevel, tempProgress, "temp", latestTemp);
        updateSensorCard(humidCard, humidValue, humidLevel, humidProgress, "humid", latestHumid);
        updateSensorCard(dustCard, dustValue, dustLevel, dustProgress, "dust", latestDust);
    }

    // ================= THEME SWITCH =================

    const themeToggle = document.getElementById("themeToggle");

    if (themeToggle) {
        const savedTheme = localStorage.getItem("dashboardTheme");

        if (savedTheme === "messenger") {
            document.body.classList.add("messenger-theme");
            themeToggle.checked = true;
        }

        themeToggle.addEventListener("change", () => {
            if (themeToggle.checked) {
                document.body.classList.add("messenger-theme");
                localStorage.setItem("dashboardTheme", "messenger");
            } else {
                document.body.classList.remove("messenger-theme");
                localStorage.setItem("dashboardTheme", "default");
            }
        });
    }

    // ================= CHART INIT =================

    const zoomPlugin = window.ChartZoom || window.zoomPlugin;

    if (zoomPlugin) {
        Chart.register(zoomPlugin);
    }

    function createChartOptions() {
        return {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: {
                    labels: {
                        color: "#cbd5e1",
                        boxWidth: 12,
                        boxHeight: 12
                    }
                },
                tooltip: {
                    backgroundColor: "rgba(15, 23, 42, 0.95)",
                    titleColor: "#ffffff",
                    bodyColor: "#cbd5e1",
                    borderColor: "rgba(255, 255, 255, 0.12)",
                    borderWidth: 1
                },
                zoom: {
                    pan: {
                        enabled: true,
                        mode: "x",
                        threshold: 5
                    },
                    zoom: {
                        wheel: {
                            enabled: false
                        },
                        pinch: {
                            enabled: true
                        },
                        mode: "x"
                    },
                    limits: {
                        x: {
                            min: 0,
                            max: 0
                        }
                    }
                }
            },
            scales: {
                x: {
                    ticks: {
                        color: "#94a3b8",
                        maxRotation: 0
                    },
                    grid: {
                        color: "rgba(148, 163, 184, 0.12)"
                    }
                },
                // y: {
                //     ticks: {
                //         color: "#94a3b8"
                //     },
                //     grid: {
                //         color: "rgba(148, 163, 184, 0.12)"
                //     }
                // }

                y: {
    min: 0,
    max: 90,
    ticks: {
        color: "#94a3b8",
        stepSize: 1,
        precision: 0,
        callback: function(value) {
            return value;
        }
    },
    grid: {
        color: "rgba(148, 163, 184, 0.12)"
    }
}
            }
        };
    }

    const tempChart = new Chart(
        document.getElementById("tempChart"),
        {
            type: "line",
            data: {
                labels: [],
                datasets: [{
                    label: "Temperature",
                    data: [],
                    borderColor: "#f97316",
                    backgroundColor: "rgba(249, 115, 22, 0.16)",
                    pointBackgroundColor: "#f97316",
                    pointRadius: 3,
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: createChartOptions()
        }
    );

    const humidChart = new Chart(
        document.getElementById("humidChart"),
        {
            type: "line",
            data: {
                labels: [],
                datasets: [{
                    label: "Humidity",
                    data: [],
                    borderColor: "#38bdf8",
                    backgroundColor: "rgba(56, 189, 248, 0.16)",
                    pointBackgroundColor: "#38bdf8",
                    pointRadius: 3,
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: createChartOptions()
        }
    );

    const dustChart = new Chart(
        document.getElementById("dustChart"),
        {
            type: "line",
            data: {
                labels: [],
                datasets: [{
                    label: "Dust",
                    data: [],
                    borderColor: "#22c55e",
                    backgroundColor: "rgba(34, 197, 94, 0.16)",
                    pointBackgroundColor: "#22c55e",
                    pointRadius: 3,
                    borderWidth: 3,
                    tension: 0.4,
                    fill: true
                }]
            },
            options: createChartOptions()
        }
    );

    function updateChartsByData(sourceData) {
        const safeData = Array.isArray(sourceData) ? sourceData : [];

        const labels = [];
        const temps = [];
        const humids = [];
        const dusts = [];

        safeData.forEach(item => {
            labels.push(item.label || formatTimeShort(item.timestamp));
            temps.push(safeNumber(item.nhiet_do));
            humids.push(safeNumber(item.do_am));
            dusts.push(safeNumber(item.bui_min));
        });

        const visiblePoints = 10;
        const endIndex = labels.length - 1;
        const startIndex = Math.max(endIndex - visiblePoints + 1, 0);

        function applyChartData(chart, dataArray) {
            chart.data.labels = labels;
            chart.data.datasets[0].data = dataArray;

            if (labels.length > 0) {
                chart.options.scales.x.min = startIndex;
                chart.options.scales.x.max = endIndex;

                if (chart.options.plugins.zoom) {
                    chart.options.plugins.zoom.limits.x.min = 0;
                    chart.options.plugins.zoom.limits.x.max = endIndex;
                }
            } else {
                delete chart.options.scales.x.min;
                delete chart.options.scales.x.max;

                if (chart.options.plugins.zoom) {
                    chart.options.plugins.zoom.limits.x.min = 0;
                    chart.options.plugins.zoom.limits.x.max = 0;
                }
            }

            chart.update();
        }

        applyChartData(tempChart, temps);
        applyChartData(humidChart, humids);
        applyChartData(dustChart, dusts);
    }

    // ================= CHART SWITCH / ENLARGE =================

    const chartTabs = document.querySelectorAll(".chart-tab");
    const chartPanels = document.querySelectorAll(".chart-panel");

    function resizeAllCharts() {
        setTimeout(() => {
            tempChart.resize();
            humidChart.resize();
            dustChart.resize();
        }, 150);
    }

    function setMainChart(targetId) {
        let smallOrder = 2;

        chartPanels.forEach(panel => {
            panel.classList.remove("chart-large", "active-chart");
            panel.style.order = smallOrder;
            smallOrder++;
        });

        const selectedPanel = document.getElementById(targetId);

        if (selectedPanel) {
            selectedPanel.classList.add("chart-large", "active-chart");
            selectedPanel.style.order = 1;
        }

        chartTabs.forEach(tab => {
            tab.classList.remove("active");

            if (tab.getAttribute("data-target") === targetId) {
                tab.classList.add("active");
            }
        });

        resizeAllCharts();
    }

    chartTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            const target = tab.getAttribute("data-target");
            setMainChart(target);
        });
    });

    chartPanels.forEach(panel => {
        panel.addEventListener("click", () => {
            setMainChart(panel.id);
        });
    });

    setMainChart("tempBox");

    // ================= HISTORY LOG =================

    function renderHistoryLog(sourceData) {
        const safeData = Array.isArray(sourceData) ? sourceData : [];

        if (!tableBody || !historyCardList) return;

        tableBody.innerHTML = "";
        historyCardList.innerHTML = "";

        safeData
            .slice()
            .reverse()
            .slice(0, 100)
            .forEach(item => {

                const temp = safeNumber(item.nhiet_do);
                const humid = safeNumber(item.do_am);
                const dust = safeNumber(item.bui_min);

                const result = checkEnvironmentStatus(temp, humid, dust);

                tableBody.innerHTML += `
                    <tr class="${result.rowClass}">
                        <td>${formatTime(item.timestamp)}</td>
                        <td>${temp}°C</td>
                        <td>${humid}%</td>
                        <td>${dust}</td>
                        <td>
                            <span class="${result.statusClass}">
                                ${result.status}
                            </span>
                        </td>
                        <td>${result.note}</td>
                    </tr>
                `;

                historyCardList.innerHTML += `
                    <div class="history-card ${result.cardClass}">
                        <div class="history-card-header">
                            <h3>
                                <span class="${result.statusClass}">
                                    ${result.icon} ${result.status}
                                </span>
                            </h3>
                            <span>${formatTime(item.timestamp)}</span>
                        </div>

                        <div class="history-data">
                            <div>
                                <small>Temp</small>
                                <strong>${temp}°C</strong>
                            </div>

                            <div>
                                <small>Humidity</small>
                                <strong>${humid}%</strong>
                            </div>

                            <div>
                                <small>Dust</small>
                                <strong>${dust}</strong>
                            </div>
                        </div>

                        <p class="history-note">${result.note}</p>
                    </div>
                `;
            });
    }

    // ================= DATE PICKER EVENT =================

    // if (summaryDatePicker) {
    //     summaryDatePicker.addEventListener("change", () => {
    //         selectedSummaryDate = summaryDatePicker.value || getTodayInputKey();

    //         if (allHistoryData.length === 0) return;

    //         refreshDateFilteredSections();
    //     });
    // }

    if (summaryDatePicker) {
    summaryDatePicker.addEventListener("change", () => {
        selectedSummaryDate = summaryDatePicker.value || getTodayInputKey();
        chartViewMode = "detail";

        if (allHistoryData.length === 0) return;

        refreshDateFilteredSections();
    });
}

if (summaryTodayBtn) {
    summaryTodayBtn.addEventListener("click", () => {
        selectedSummaryDate = getTodayInputKey();
        chartViewMode = "overview";

        if (summaryDatePicker) {
            summaryDatePicker.value = selectedSummaryDate;
        }

        if (allHistoryData.length === 0) return;

        refreshDateFilteredSections();
    });
}

    // ================= LIVE CLOCK =================

    updateLiveClock();
    setInterval(updateLiveClock, 1000);

    // ================= FIREBASE CONNECTION WATCH =================

    updateFirebaseConnection("checking");

    database.ref(".info/connected").on("value", (snapshot) => {
        firebaseIsConnected = snapshot.val() === true;

        if (firebaseIsConnected) {
            updateFirebaseConnection("connected");
        } else {
            updateFirebaseConnection("disconnected");
        }

        updateSystemHealth(firebaseIsConnected, currentLatestRecord);
    });

    // ================= FIREBASE DATA =================

    database.ref("/IoT_Based_Environmental/history")
        .on("value", (snapshot) => {

            const dataList = [];

            snapshot.forEach((child) => {
                dataList.push(child.val());
            });

            if (dataList.length === 0) {
                allHistoryData = [];
                currentLatestRecord = null;

                resetSummary(getTodayInputKey());
                updateChartsByData([]);
                renderHistoryLog([]);
                updateSystemHealth(firebaseIsConnected, null);

                return;
            }

            dataList.sort((a, b) => {
                return safeNumber(a.timestamp) - safeNumber(b.timestamp);
            });

            allHistoryData = dataList;
            currentLatestRecord = dataList[dataList.length - 1];

            const todayInput = getTodayInputKey();

            if (summaryDatePicker) {
                summaryDatePicker.min = getDateInputKey(dataList[0].timestamp);
                summaryDatePicker.max = todayInput;

                if (!summaryDatePicker.value) {
                    summaryDatePicker.value = todayInput;
                }
            }

            if (!selectedSummaryDate) {
                selectedSummaryDate = todayInput;
            }

            updateCurrentEnvironment(currentLatestRecord);
            updateSystemHealth(firebaseIsConnected, currentLatestRecord);

            refreshDateFilteredSections();

            console.log("Loaded:", dataList.length, "records");

        }, (error) => {
            console.error("Firebase read error:", error);
            updateFirebaseConnection("disconnected");
            updateSystemHealth(false, currentLatestRecord);
        });

    // ================= PWA SERVICE WORKER =================

    if ("serviceWorker" in navigator) {
        navigator.serviceWorker.register("./sw.js")
            .then(() => {
                console.log("Service Worker registered");
            })
            .catch((error) => {
                console.error("Service Worker registration failed:", error);
            });
    }

};