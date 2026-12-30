// Ejecutable para Windows x64. Muestra la misma aplicación local con WebView2.
using System;
using System.Drawing;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;
using System.Reflection;
[assembly: AssemblyTitle("Metro Ciudad de México")]
[assembly: AssemblyVersion("0.3.0.0")]
public sealed class Metro : Form {
    readonly WebView2 browser = new WebView2();
    readonly bool test;
    readonly Timer timeout = new Timer { Interval=85000 };
    static string root = AppDomain.CurrentDomain.BaseDirectory;
    static string origin = "https://metro-cdmx.example/";
    public Metro(bool check) {
        test=check;
        Text="Metro Ciudad de México   •   Simulador independiente";
        ClientSize=new Size(1280,760);
        MinimumSize=new Size(620,460);
        StartPosition=FormStartPosition.CenterScreen;
        BackColor=Color.FromArgb(2,19,34);
        browser.Dock=DockStyle.Fill;
        browser.DefaultBackgroundColor=BackColor;
        Controls.Add(browser);
        if(test){Opacity=0;ShowInTaskbar=false;timeout.Tick+=(a,b)=>Finish("Timeout",2);timeout.Start();}
        Shown+=LoadApp;
    }
    void Finish(string message,int code){
        if(test)File.WriteAllText(Path.Combine(Path.GetTempPath(),"metro-smoke.log"),message);
        else if(code!=0)MessageBox.Show(message,"Metro Ciudad de México");
        Environment.ExitCode=code;
        Close();
    }
    async void LoadApp(object sender,EventArgs args){
        try{
            string profile=Path.Combine(test?Path.GetTempPath():Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"MetroCDMX","Edge");
            var env=await CoreWebView2Environment.CreateAsync(null,profile);
            await browser.EnsureCoreWebView2Async(env);
            var view=browser.CoreWebView2;
            view.Settings.AreDevToolsEnabled=false;
            view.Settings.AreHostObjectsAllowed=false;
            view.Settings.AreDefaultContextMenusEnabled=false;
            view.Settings.IsStatusBarEnabled=false;
            view.SetVirtualHostNameToFolderMapping("metro-cdmx.example",Path.Combine(root,"juego"),CoreWebView2HostResourceAccessKind.Deny);
            view.NewWindowRequested+=(o,e)=>{
                e.Handled=true;
                Uri target;
                if(Uri.TryCreate(e.Uri,UriKind.Absolute,out target)&&target.Scheme=="https"&&
                    (target.Host=="www.paypal.com"||target.Host=="github.com"||target.Host=="datos.cdmx.gob.mx"||
                    target.Host=="commons.wikimedia.org"||target.Host=="www.youtube.com"||
                    (target.Host=="bsenzio.github.io"&&target.AbsolutePath=="/metro-cdmx-simulador/atlas.html")||
                    target.Host=="es.wikipedia.org"||target.Host=="metro.cdmx.gob.mx"||target.Host=="mexicocity.cdmx.gob.mx"))
                    Process.Start(new ProcessStartInfo(target.AbsoluteUri){UseShellExecute=true});
            };
            view.NavigationStarting+=(o,e)=>{if(!e.Uri.StartsWith(origin,StringComparison.OrdinalIgnoreCase))e.Cancel=true;};
            view.ContainsFullScreenElementChanged+=(o,e)=>{
                FormBorderStyle=view.ContainsFullScreenElement?FormBorderStyle.None:FormBorderStyle.Sizable;
                WindowState=view.ContainsFullScreenElement?FormWindowState.Maximized:FormWindowState.Normal;
            };
            view.NavigationCompleted+=async(o,e)=>{
                if(!e.IsSuccess){Finish("No se pudo abrir el juego. Extrae toda la carpeta antes de abrir MetroCDMX.exe.",3);return;}
                await view.ExecuteScriptAsync(@"document.addEventListener('submit',function(event){
                  const form=event.target;
                  if(form.id==='donar'){event.preventDefault();window.open(form.action+'?'+new URLSearchParams(new FormData(form)),'_blank');}
                })");
                if(test){
                    await view.ExecuteScriptAsync(@"document.querySelector('#drive').value='auto';document.querySelector('#start').click();");
                    for(int i=0;i<100;i++){
                        await System.Threading.Tasks.Task.Delay(600);
                        string state=await view.ExecuteScriptAsync(@"document.querySelector('#game').hidden?'waiting':document.querySelector('#stopName').textContent");
                        if(state.Contains("Cuatro Caminos")){Finish("OK "+state,0);return;}
                    }
                    Finish(await view.ExecuteScriptAsync("document.body.innerText.substring(0,750)"),4);
                }
            };
            view.Navigate(origin+"index.html");
        }catch(Exception ex){
            Finish("Se necesita Microsoft Edge WebView2 Runtime de 64 bits y todos los archivos de la carpeta.\r\n"+ex.Message,1);
        }
    }
    [STAThread] static void Main(string[] args){
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Metro(args.Length>0&&args[0]=="--test"));
    }
}
