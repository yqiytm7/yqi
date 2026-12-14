# Altron UI - read and operate any Windows program through UI Automation.
# Input: $env:ALTRON_ARGS (JSON). Output: one JSON object.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public class AW {
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int n);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] public static extern void mouse_event(int f, int x, int y, int d, int e);
  [DllImport("user32.dll")] public static extern void keybd_event(byte k, byte s, int f, int e);
}
"@
$A = if ($env:ALTRON_ARGS) { $env:ALTRON_ARGS | ConvertFrom-Json } else { New-Object psobject }
$AE = [System.Windows.Automation.AutomationElement]
$TS = [System.Windows.Automation.TreeScope]
$CT = [System.Windows.Automation.ControlType]

function Out($o) { $o | ConvertTo-Json -Depth 5 -Compress; exit 0 }
function Prop($n) { if ($A.PSObject.Properties[$n]) { return $A.$n } else { return $null } }

function TopWindows {
  $all = $AE::RootElement.FindAll($TS::Children, [System.Windows.Automation.Condition]::TrueCondition)
  $out = @()
  foreach ($w in $all) { try { $n = $w.Current.Name; if ($n -and -not $w.Current.IsOffscreen) { $out += $w } } catch {} }
  return $out
}
function GetWin {
  $t = Prop 'window'
  if (-not $t) { return $AE::FromHandle([AW]::GetForegroundWindow()) }
  foreach ($w in TopWindows) { if ($w.Current.Name -like "*$t*") { return $w } }
  throw "window not found: $t (use cmd=windows to see open windows)"
}
function Focus($w) {
  $h = [IntPtr]$w.Current.NativeWindowHandle
  if ($h -ne [IntPtr]::Zero) { if ([AW]::IsIconic($h)) { [AW]::ShowWindow($h, 9) | Out-Null }; [AW]::keybd_event(0x12,0,0,0); [AW]::SetForegroundWindow($h) | Out-Null; [AW]::keybd_event(0x12,0,2,0) }
  Start-Sleep -Milliseconds 300
}
function TypeName($e) { return ($e.Current.ControlType.ProgrammaticName -replace '^ControlType\.', '') }
function Elems($w) {
  $cond = New-Object System.Windows.Automation.PropertyCondition($AE::IsOffscreenProperty, $false)
  $all = $w.FindAll($TS::Descendants, $cond)
  $out = New-Object System.Collections.ArrayList
  foreach ($e in $all) {
    if ($out.Count -ge 400) { break }
    try {
      $c = $e.Current; $ty = TypeName $e
      if ($ty -in @('Pane','Group','Custom','Separator','Thumb','ScrollBar','TitleBar','Image','Text') -and -not $c.Name) { continue }
      if (-not $c.Name -and -not $c.AutomationId -and $ty -notin @('Edit','ComboBox','DataItem','ListItem','TreeItem')) { continue }
      [void]$out.Add($e)
    } catch {}
  }
  return $out
}
function Val($e) { try { $p = $e.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern); return [string]$p.Current.Value } catch { return $null } }
function Describe($e, $i) {
  $c = $e.Current; $r = $c.BoundingRectangle
  $o = [ordered]@{ i = $i; type = (TypeName $e); name = ([string]$c.Name).Substring(0, [Math]::Min(80, ([string]$c.Name).Length)) }
  if ($c.AutomationId) { $o.id = [string]$c.AutomationId }
  $v = Val $e; if ($v) { $o.value = $v.Substring(0, [Math]::Min(60, $v.Length)) }
  if (-not $c.IsEnabled) { $o.disabled = $true }
  if (-not $r.IsEmpty) { $o.x = [int]($r.X + $r.Width / 2); $o.y = [int]($r.Y + $r.Height / 2) }
  return $o
}
function Find($w) {
  $name = [string](Prop 'name'); $ty = [string](Prop 'ctype'); $idx = [int](Prop 'index')
  $list = Elems $w
  $hits = @($list | Where-Object { (-not $ty -or (TypeName $_) -eq $ty) -and ((($_.Current.Name) -eq $name) -or ($_.Current.AutomationId -eq $name)) })
  if ($hits.Count -eq 0) { $hits = @($list | Where-Object { (-not $ty -or (TypeName $_) -eq $ty) -and ((($_.Current.Name) -like "*$name*") -or ($_.Current.AutomationId -like "*$name*")) }) }
  if ($hits.Count -eq 0) { throw "element not found: '$name'" + $(if ($ty) { " ($ty)" } else { "" }) + " - use cmd=list to see what is on screen" }
  if ($idx -ge $hits.Count) { $idx = 0 }
  return $hits[$idx]
}
function MouseClick($x, $y, $double) {
  [AW]::SetCursorPos($x, $y) | Out-Null; Start-Sleep -Milliseconds 80
  [AW]::mouse_event(2, 0, 0, 0, 0); [AW]::mouse_event(4, 0, 0, 0, 0)
  if ($double) { Start-Sleep -Milliseconds 60; [AW]::mouse_event(2, 0, 0, 0, 0); [AW]::mouse_event(4, 0, 0, 0, 0) }
}
function Esc($t) { return ([string]$t -replace '([+^%~(){}\[\]])', '{$1}') -replace "`r?`n", '{ENTER}' }

$cmd = [string](Prop 'cmd')
switch ($cmd) {
  'windows' {
    $fg = [AW]::GetForegroundWindow()
    $o = @(); foreach ($w in TopWindows) { $o += [ordered]@{ name = $w.Current.Name; app = $(try { (Get-Process -Id $w.Current.ProcessId).ProcessName } catch { '' }); active = ([IntPtr]$w.Current.NativeWindowHandle -eq $fg) } }
    Out @{ windows = $o }
  }
  'focus' { $w = GetWin; Focus $w; Out @{ ok = $true; window = $w.Current.Name } }
  'open' {
    $app = [string](Prop 'app'); if (-not $app) { throw 'app missing' }
    $args2 = Prop 'args'
    if ($args2) { Start-Process -FilePath $app -ArgumentList $args2 } else { Start-Process -FilePath $app }
    Start-Sleep -Seconds 3
    $w = $AE::FromHandle([AW]::GetForegroundWindow()); Out @{ ok = $true; active = $w.Current.Name }
  }
  'list' {
    $w = GetWin; if (Prop 'window') { Focus $w }
    $i = 0; $items = @(); foreach ($e in (Elems $w)) { $items += (Describe $e $i); $i++ }
    Out @{ window = $w.Current.Name; count = $items.Count; items = $items }
  }
  'click' {
    $w = GetWin; Focus $w; $e = Find $w; $how = ''
    $dbl = [bool](Prop 'double')
    if (-not $dbl) {
      try { $e.GetCurrentPattern([System.Windows.Automation.InvokePattern]::Pattern).Invoke(); $how = 'invoke' } catch {}
      if (-not $how) { try { $e.GetCurrentPattern([System.Windows.Automation.SelectionItemPattern]::Pattern).Select(); $how = 'select' } catch {} }
      if (-not $how) { try { $e.GetCurrentPattern([System.Windows.Automation.TogglePattern]::Pattern).Toggle(); $how = 'toggle' } catch {} }
      if (-not $how) { try { $p = $e.GetCurrentPattern([System.Windows.Automation.ExpandCollapsePattern]::Pattern); if ($p.Current.ExpandCollapseState -eq 'Collapsed') { $p.Expand() } else { $p.Collapse() }; $how = 'expand' } catch {} }
    }
    if (-not $how) { $r = $e.Current.BoundingRectangle; MouseClick ([int]($r.X + $r.Width / 2)) ([int]($r.Y + $r.Height / 2)) $dbl; $how = 'mouse' }
    Start-Sleep -Milliseconds 600
    Out @{ ok = $true; clicked = $e.Current.Name; type = (TypeName $e); how = $how; active = ($AE::FromHandle([AW]::GetForegroundWindow())).Current.Name }
  }
  'type' {
    $w = GetWin; Focus $w; $text = [string](Prop 'text'); $how = ''
    if (Prop 'name') {
      $e = Find $w
      try { $e.SetFocus() } catch {}
      if (-not (Prop 'append')) { try { $e.GetCurrentPattern([System.Windows.Automation.ValuePattern]::Pattern).SetValue($text); $how = 'value' } catch {} }
    }
    if (-not $how) { [System.Windows.Forms.SendKeys]::SendWait((Esc $text)); $how = 'keys' }
    Start-Sleep -Milliseconds 300
    Out @{ ok = $true; how = $how }
  }
  'keys' {
    if (Prop 'window') { Focus (GetWin) }
    [System.Windows.Forms.SendKeys]::SendWait([string](Prop 'keys')); Start-Sleep -Milliseconds 500
    Out @{ ok = $true; active = ($AE::FromHandle([AW]::GetForegroundWindow())).Current.Name }
  }
  'mouse' {
    if (Prop 'window') { Focus (GetWin) }
    MouseClick ([int](Prop 'x')) ([int](Prop 'y')) ([bool](Prop 'double')); Start-Sleep -Milliseconds 500
    Out @{ ok = $true }
  }
  'shot' {
    if (Prop 'window') { Focus (GetWin) }
    $b = [System.Windows.Forms.SystemInformation]::VirtualScreen
    $bmp = New-Object System.Drawing.Bitmap $b.Width, $b.Height
    $g = [System.Drawing.Graphics]::FromImage($bmp); $g.CopyFromScreen($b.Left, $b.Top, 0, 0, $bmp.Size)
    $d = Join-Path $env:USERPROFILE 'AltronWork\screens'; New-Item -ItemType Directory -Force -Path $d | Out-Null
    $f = Join-Path $d ('screen_' + (Get-Date -Format 'yyyyMMdd_HHmmss') + '.png')
    $bmp.Save($f, [System.Drawing.Imaging.ImageFormat]::Png); $g.Dispose(); $bmp.Dispose()
    Out @{ ok = $true; path = $f }
  }
  default { throw "unknown ui cmd '$cmd' (windows, focus, open, list, click, type, keys, mouse, shot)" }
}
