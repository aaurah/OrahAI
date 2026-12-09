package site.orahdex.ai.nativeapp;
import android.app.*;
import android.os.*;
import android.content.*;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import java.io.*;
import java.util.concurrent.*;
public class MainActivity extends Activity {
 static final String PERM="com.termux.permission.RUN_COMMAND", PREFIX="/data/data/com.termux/files/usr";
 static MainActivity active;
 LinearLayout root, panel, nav; WebView web; EditText input; TextView output, state; ScrollView scroll;
 ExecutorService worker=Executors.newSingleThreadExecutor(); volatile Process process; boolean busy=false; String pending=null; int request=0; File workspace;
 static void receive(String s){MainActivity a=active;if(a!=null)a.runOnUiThread(()->{a.append(s);a.busy=false;a.state.setText("Termux result received");});}
 public void onCreate(Bundle b){super.onCreate(b);active=this;workspace=new File(getFilesDir(),"workspace");workspace.mkdirs();
 root=new LinearLayout(this);root.setOrientation(1);root.setBackgroundColor(0xff080d0b);root.setPadding(10,10,10,10);setContentView(root);
 root.setOnApplyWindowInsetsListener((v,i)->{android.graphics.Insets n=i.getInsets(WindowInsets.Type.systemBars());v.setPadding(n.left+10,n.top+10,n.right+10,n.bottom+10);return i;});
 nav=new LinearLayout(this);root.addView(nav);button(nav,"Chat",()->showChat());button(nav,"Shell",()->showShell());button(nav,"Termux",()->connect());
 web=new WebView(this);web.getSettings().setJavaScriptEnabled(true);web.getSettings().setDomStorageEnabled(true);web.getSettings().setAllowFileAccess(false);web.getSettings().setAllowContentAccess(false);web.getSettings().setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
 web.setWebViewClient(new WebViewClient(){public boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r){Uri u=r.getUrl();if("https".equals(u.getScheme())&&"ai.orahdex.site".equals(u.getHost()))return false;if("https".equals(u.getScheme()))startActivity(new Intent(Intent.ACTION_VIEW,u));return true;}});
 root.addView(web,new LinearLayout.LayoutParams(-1,0,1));web.loadUrl("https://ai.orahdex.site/");
 panel=new LinearLayout(this);panel.setOrientation(1);root.addView(panel,new LinearLayout.LayoutParams(-1,0,1));
 state=new TextView(this);state.setTextColor(0xffa5efc8);state.setText("Private Android shell · no root");panel.addView(state);
 scroll=new ScrollView(this);output=new TextView(this);output.setTextColor(0xffc8f3d9);output.setTypeface(android.graphics.Typeface.MONOSPACE);output.setTextIsSelectable(true);scroll.addView(output);panel.addView(scroll,new LinearLayout.LayoutParams(-1,0,1));
 input=new EditText(this);input.setHint("Enter shell command");input.setTextColor(Color.WHITE);input.setHintTextColor(0xff91a398);panel.addView(input);
 LinearLayout row=new LinearLayout(this);panel.addView(row);button(row,"Local run",()->runLocal());button(row,"Termux run",()->runTermux());button(row,"Stop local",()->{Process p=process;if(p!=null)p.destroyForcibly();});button(row,"Clear",()->output.setText(""));
 showChat();}
 void button(LinearLayout l,String s,Runnable r){Button b=new Button(this);b.setText(s);b.setAllCaps(false);b.setTextColor(0xffa5efc8);l.addView(b,new LinearLayout.LayoutParams(0,-2,1));b.setOnClickListener(v->r.run());}
 void showChat(){web.setVisibility(View.VISIBLE);panel.setVisibility(View.GONE);}
 void showShell(){web.setVisibility(View.GONE);panel.setVisibility(View.VISIBLE);}
 void append(String s){String old=output.getText().toString();String next=old+"\n"+s;output.setText(next.length()>80000?next.substring(next.length()-80000):next);scroll.post(()->scroll.fullScroll(View.FOCUS_DOWN));}
 void runLocal(){String cmd=input.getText().toString().trim();if(busy||cmd.isEmpty())return;busy=true;input.setText("");append("$ "+cmd);state.setText("Running local command…");worker.submit(()->{try{
 Process p=new ProcessBuilder("/system/bin/sh","-c",cmd).directory(workspace).redirectErrorStream(true).start();process=p;ScheduledExecutorService watchdog=Executors.newSingleThreadScheduledExecutor();watchdog.schedule(()->p.destroyForcibly(),60,TimeUnit.SECONDS);
 try(InputStream in=p.getInputStream()){byte[] buf=new byte[4096];int n;while((n=in.read(buf))!=-1){String s=new String(buf,0,n,java.nio.charset.StandardCharsets.UTF_8);runOnUiThread(()->append(s));}}finally{watchdog.shutdownNow();}
 int code=p.waitFor();runOnUiThread(()->append("Exit: "+code));}catch(Exception e){runOnUiThread(()->append(e.toString()));}finally{process=null;runOnUiThread(()->{busy=false;state.setText("Local shell ready");});}});}
 boolean installed(){try{getPackageManager().getPackageInfo("com.termux",0);return true;}catch(Exception e){return false;}}
 void connect(){showShell();if(!installed()){new AlertDialog.Builder(this).setTitle("Install Termux companion").setMessage("Android requires you to install Termux separately. Open the official F-Droid listing.").setPositiveButton("Open listing",(d,w)->startActivity(new Intent(Intent.ACTION_VIEW,Uri.parse("https://f-droid.org/packages/com.termux/")))).setNegativeButton("Later",null).show();return;}if(checkSelfPermission(PERM)!=PackageManager.PERMISSION_GRANTED){requestPermissions(new String[]{PERM},7);}else state.setText("Termux permission granted · enable allow-external-apps in Termux");}
 void runTermux(){String cmd=input.getText().toString().trim();if(busy||cmd.isEmpty())return;if(!installed()||checkSelfPermission(PERM)!=PackageManager.PERMISSION_GRANTED){connect();return;}new AlertDialog.Builder(this).setTitle("Approve Termux command").setMessage(cmd).setNegativeButton("Cancel",null).setPositiveButton("Run",(d,w)->sendTermux(cmd)).show();}
 void sendTermux(String cmd){try{busy=true;append("Termux $ "+cmd);state.setText("Waiting for Termux result…");Intent i=new Intent("com.termux.RUN_COMMAND");i.setClassName("com.termux","com.termux.app.RunCommandService");i.putExtra("com.termux.RUN_COMMAND_PATH",PREFIX+"/bin/bash");i.putExtra("com.termux.RUN_COMMAND_ARGUMENTS",new String[]{"-lc",cmd});i.putExtra("com.termux.RUN_COMMAND_BACKGROUND",true);
 Intent callback=new Intent(this,TermuxResult.class);PendingIntent pi=PendingIntent.getBroadcast(this,++request,callback,PendingIntent.FLAG_ONE_SHOT|PendingIntent.FLAG_MUTABLE);i.putExtra("com.termux.RUN_COMMAND_PENDING_INTENT",pi);startService(i);
 new Handler(Looper.getMainLooper()).postDelayed(()->{if(busy&&state.getText().toString().startsWith("Waiting")){busy=false;state.setText("Result not received; check Termux settings. Command may still be running.");}},120000);
 }catch(Exception e){busy=false;append(e.toString());state.setText("Termux connection failed");}}
 @Override protected void onDestroy(){if(active==this)active=null;if(process!=null)process.destroyForcibly();worker.shutdownNow();web.destroy();super.onDestroy();}
}
