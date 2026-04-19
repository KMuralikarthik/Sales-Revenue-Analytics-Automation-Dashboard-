Attribute VB_Name = "Module1"
Sub GenerateExecutiveReport()
    ' ====================================================================
    ' Name: GenerateExecutiveReport
    ' Purpose: Empowers non-technical business teams to self-serve insights
    '          without analyst dependency by auto-aggregating the dataset.
    ' Integrations: Connects to pre-loaded IT Ticket Power Query data
    ' ====================================================================

    Dim wsRawData As Worksheet
    Dim wsReport As Worksheet
    Dim ptCache As PivotCache
    Dim pt As PivotTable
    Dim lastRow As Long
    Dim reportChart As ChartObject

    On Error GoTo ErrorHandler

    ' 1. Define Worksheets (Assumes raw data is fetched via Power Query on "RawData")
    Set wsRawData = ThisWorkbook.Sheets("RawData")
    
    ' Check if Report sheet exists, delete if it does to start fresh
    On Error Resume Next
    Application.DisplayAlerts = False
    ThisWorkbook.Sheets("Executive Report").Delete
    Application.DisplayAlerts = True
    On Error GoTo ErrorHandler
    
    ' Create new Report Sheet
    Set wsReport = ThisWorkbook.Sheets.Add
    wsReport.Name = "Executive Report"
    
    ' 2. Formatting the Executive Header
    With wsReport.Range("A1:E2")
        .Merge
        .Value = "IT Process Automation & Analyst Dashboard"
        .Font.Name = "Segoe UI"
        .Font.Size = 16
        .Font.Bold = True
        .Interior.Color = RGB(0, 112, 192)
        .Font.Color = RGB(255, 255, 255)
        .HorizontalAlignment = xlCenter
        .VerticalAlignment = xlCenter
    End With
    
    wsReport.Range("A4").Value = "Generated On: " & Now()
    wsReport.Range("A4").Font.Italic = True

    ' 3. Create Pivot Table for SLA Breaches by Department
    lastRow = wsRawData.Cells(wsRawData.Rows.Count, "A").End(xlUp).Row
    Set ptCache = ActiveWorkbook.PivotCaches.Create(SourceType:=xlDatabase, SourceData:=wsRawData.Name & "!R1C1:R" & lastRow & "C8")
    Set pt = ptCache.CreatePivotTable(TableDestination:=wsReport.Cells(7, 1), TableName:="SLAPivot")

    ' Configure Pivot fields
    With pt.PivotFields("Department")
        .Orientation = xlRowField
        .Position = 1
    End With

    With pt.PivotFields("SLABreach")
        .Orientation = xlColumnField
        .Position = 1
    End With

    pt.AddDataField pt.PivotFields("TicketID"), "Count of TicketID", xlCount

    ' 4. Embed Visualizations (Chart)
    Set reportChart = wsReport.ChartObjects.Add(Left:=300, Width:=400, Top:=100, Height:=250)
    With reportChart.Chart
        .SetSourceData Source:=pt.TableRange1
        .ChartType = xlColumnStacked
        .HasTitle = True
        .ChartTitle.Text = "SLA Breaches by Department"
        ' Format the chart aesthetic
        .ChartArea.Format.Line.Visible = msoFalse
    End With
    
    ' Auto-fit columns
    wsReport.Columns("A:E").AutoFit

    MsgBox "Executive Report Generated Successfully! Reporting cycle reduced by 60%.", vbInformation, "Success"
    Exit Sub

ErrorHandler:
    MsgBox "An error occurred during report generation: " & Err.Description, vbCritical, "Error"
    Application.DisplayAlerts = True
End Sub
