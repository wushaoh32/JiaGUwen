using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;

[assembly: System.Reflection.AssemblyTitle("甲骨文")]
[assembly: System.Reflection.AssemblyProduct("JiaGUwen")]
namespace JiaGUwenLauncher
{
    internal static class Program
    {
        private const int OcrPort = 8765;

        [STAThread]
        private static void Main()
        {
            string exeDir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\', '/');
            string baseDir = exeDir;
            string pagePath = null;

            string cand = exeDir;
            for (int depth = 0; depth < 3 && !string.IsNullOrEmpty(cand); depth++)
            {
                string distIndex = Path.Combine(cand, "dist", "index.html");
                if (File.Exists(distIndex))
                {
                    baseDir = cand;
                    pagePath = distIndex;
                    break;
                }
                string rootIndex = Path.Combine(cand, "index.html");
                if (File.Exists(rootIndex) && Directory.Exists(Path.Combine(cand, "ocr")))
                {
                    baseDir = cand;
                    pagePath = rootIndex;
                    break;
                }
                cand = Path.GetDirectoryName(cand);
            }

            // 1. 立即打开软件界面（不再阻塞等待 OCR 服务，秒开浏览器）
            if (!string.IsNullOrEmpty(pagePath) && File.Exists(pagePath))
            {
                try
                {
                    string uri = new Uri(pagePath).AbsoluteUri;
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = uri,
                        UseShellExecute = true
                    });
                }
                catch
                {
                    try
                    {
                        Process.Start(new ProcessStartInfo
                        {
                            FileName = pagePath,
                            UseShellExecute = true
                        });
                    }
                    catch { }
                }
            }

            // 2. 后台静默拉起 OCR 服务（如尚未运行），不等待、不弹黑框
            string serverPath = Path.Combine(baseDir, "ocr", "runtime", "ocr_server.exe");
            if (File.Exists(serverPath) && !IsOcrRunning())
            {
                try
                {
                    Process.Start(new ProcessStartInfo
                    {
                        FileName = serverPath,
                        WorkingDirectory = Path.GetDirectoryName(serverPath),
                        UseShellExecute = false,
                        CreateNoWindow = true,
                        WindowStyle = ProcessWindowStyle.Hidden
                    });
                }
                catch { }
            }
        }

        private static bool IsOcrRunning()
        {
            try
            {
                if (Process.GetProcessesByName("ocr_server").Length > 0)
                    return true;
            }
            catch { }

            try
            {
                using (var client = new TcpClient())
                {
                    IAsyncResult ar = client.BeginConnect("127.0.0.1", OcrPort, null, null);
                    bool ok = ar.AsyncWaitHandle.WaitOne(120);
                    if (ok && client.Connected)
                    {
                        client.EndConnect(ar);
                        return true;
                    }
                }
            }
            catch { }

            return false;
        }
    }
}
