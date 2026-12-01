
test("India portal defaults country for upstream search command",()=>{
  for (const [flags,expected] of [[[], "IN"], [["--country","IN"], "IN"], [["--country","US"], "US"]] as const) {
    const r=run(["search","-q","Java","--limit","5",...flags],{VERTICES_FIXTURE_EXPECT_COUNTRY:expected});
    assert.equal(r.status,0,r.stderr);
    assert.equal(JSON.parse(r.stdout).results[0].id,"fixture-1");
  }
});
