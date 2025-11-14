using Microsoft.AspNetCore.Components.Web;
using Microsoft.AspNetCore.Components.WebAssembly.Hosting;
using System.Net.Http.Headers;
using EPublishingAppWasm;

var builder = WebAssemblyHostBuilder.CreateDefault(args);

builder.RootComponents.Add<App>("#app");
builder.RootComponents.Add<HeadOutlet>("head::after");

// ⚙️ --- Supabase Configuration ---
var supabaseUrl = "https://ykksfuphjwadbugdtdft.supabase.co"; // 🟢 Replace with your Supabase URL
var supabaseAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inlra3NmdXBoandhZGJ1Z2R0ZGZ0Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjI3NjQ5ODIsImV4cCI6MjA3ODM0MDk4Mn0.ec9WEejmaY1BaJhlXcp9OfwhKDkaBSEXrN-T8WExsNM"; // 🟢 Replace with your anon key

// ✅ Configure HttpClient for Supabase REST API 
builder.Services.AddScoped(sp =>
{
    var http = new HttpClient { BaseAddress = new Uri($"{supabaseUrl}/") };
    http.DefaultRequestHeaders.Add("apikey", supabaseAnonKey);
    http.DefaultRequestHeaders.Add("Authorization", $"Bearer {supabaseAnonKey}");
    http.DefaultRequestHeaders.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
    return http;
});

await builder.Build().RunAsync();
