package site.orahdex.ai.nativeapp;
import android.content.*;
import android.os.Bundle;
public class TermuxResult extends BroadcastReceiver {
 public void onReceive(Context c, Intent i) {
  Bundle b=i.getBundleExtra("result"); if(b==null)return;
  String result="Exit: "+b.getInt("exitCode",-1)+"\n"+b.getString("stdout","")+"\n"+b.getString("stderr","")+"\n"+b.getString("errmsg","");
  MainActivity.receive(result.length()>64000?result.substring(0,64000):result);
 }
}
