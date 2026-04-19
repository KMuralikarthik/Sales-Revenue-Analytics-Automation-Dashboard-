let
    // 1. Ingest Data from corresponding SharePoint List (simulated here via CSV)
    Source = Csv.Document(File.Contents("data\SharePoint_ITTickets.csv"),[Delimiter=",", Columns=8, Encoding=1252, QuoteStyle=QuoteStyle.None]),
    
    // 2. Promote Headers
    PromotedHeaders = Table.PromoteHeaders(Source, [PromoteAllScalars=true]),
    
    // 3. Define Clean Data Types (Crucial for Power BI memory optimization)
    ChangedTypes = Table.TransformColumnTypes(PromotedHeaders,{
        {"TicketID", type text}, 
        {"Priority", type text}, 
        {"CreationDate", type date}, 
        {"ResolutionDate", type date}, 
        {"Status", type text}, 
        {"AssignedTo", type text}, 
        {"Department", type text}, 
        {"SLABreach", type logical}
    }),
    
    // 4. Data Validation: Replace null text values with standardized "Unassigned"
    ReplaceNulls = Table.ReplaceValue(ChangedTypes,null,"Unassigned",Replacer.ReplaceValue,{"AssignedTo"}),
    
    // 5. Calculate Cycle Time (Days to Resolve)
    // If ticket is open, calculate days between creation and DateTime.LocalNow(), otherwise Resolution - Creation.
    AddedCycleTime = Table.AddColumn(ReplaceNulls, "ReportingCycleDays", each 
        if [ResolutionDate] = null then Duration.Days(DateTime.Date(DateTime.LocalNow()) - [CreationDate]) 
        else Duration.Days([ResolutionDate] - [CreationDate]), 
        Int64.Type
    ),
    
    // 6. Data Validation: Ensure Cycle Days are non-negative
    ValidateCycle = Table.ReplaceValue(AddedCycleTime, each [ReportingCycleDays], each if [ReportingCycleDays] < 0 then 0 else [ReportingCycleDays], Replacer.ReplaceValue, {"ReportingCycleDays"}),

    // 7. Flag SLA Deviations (If priority is High/Critical and cycle > 2 days)
    FlagSLA = Table.AddColumn(ValidateCycle, "IsCriticalSLABreach", each 
        if ([Priority] = "High" or [Priority] = "Critical") and [ReportingCycleDays] > 2 then true else false, 
        type logical
    ),

    // 8. Sorting for executive consumption (Latest tickets first)
    SortedRows = Table.Sort(FlagSLA,{{"CreationDate", Order.Descending}})
in
    SortedRows
