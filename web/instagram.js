// Keep this window independent of the post date filter. Reach is not additive.
export async function instagramSummary(id,get){
 const until=Math.floor(Date.now()/1000)
 const [profile,insights]=await Promise.allSettled([
  get(id,{fields:'username,followers_count,media_count'}),
  get(id+'/insights',{metric:'reach,views',period:'day',metric_type:'total_value',since:until-7*86400,until})
 ])
 const metric=name=>insights.value?.data?.find(m=>m.name===name)?.total_value?.value
 return {id,username:profile.value?.username,followers:profile.value?.followers_count,
  count:profile.value?.media_count,reach:metric('reach'),views:metric('views'),
  denied:insights.status==='rejected',at:Date.now()}
}
