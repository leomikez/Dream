const endpoint = "http://127.0.0.1:17888/current";

function sendCurrentPage() {
  const status = document.getElementById("status");
  chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
    const url = tabs && tabs[0] ? tabs[0].url : "";
    if (!url || !/^https?:/i.test(url)) {
      status.textContent = "当前页面不是可下载的网页。";
      return;
    }
    status.textContent = "正在发送…";
    fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ url }),
    })
      .then((resp) => resp.json())
      .then((data) => {
        status.textContent = data.ok
          ? "已发送到之视下载，请查看应用窗口。"
          : "发送失败：" + (data.error || "未知错误");
      })
      .catch(() => {
        status.textContent = "无法连接之视下载，请先启动应用。";
      });
  });
}

document.getElementById("send").addEventListener("click", sendCurrentPage);
sendCurrentPage();
